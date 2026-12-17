import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  ViewEncapsulation,
} from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { HLM_CHART_THEME, HlmChartImports, hlmChartTooltip } from '@spartan-ng/helm/chart';
import type { ChartOptions } from '@tanstack/angular-charts';
import { cell, defineChart } from '@tanstack/charts';
import { scaleBand } from '@tanstack/charts/scales/band';
import { mediaQuery } from '@web/shared/utils/media-query.util';
import {
  animationFrames,
  combineLatest,
  distinctUntilChanged,
  map,
  type Observable,
  of,
  scan,
  startWith,
  switchMap,
  takeWhile,
} from 'rxjs';
import { ChunkLegendComponent } from '../chunk-legend/chunk-legend.component';
import type { ChunkCell } from './chunk-cell.interface';
import type { ChunkGroup } from './chunk-group.interface';
import { currentChunk } from './current-chunk.util';
import { groupChunks } from './group-chunks.util';

/** Chunk state union. */
type ChunkState = ChunkCell['state'];

/** One grouped chunk cell positioned in the map grid. */
interface ChunkDatum {
  /** Zero-based column in the grid. */
  readonly column: number;
  /** Zero-based row in the grid. */
  readonly row: number;
  /** Zero-based index of the first chunk in the cell. */
  readonly startIndex: number;
  /** Worst chunk state in the cell. */
  readonly state: ChunkState;
  /** Whether the cell is the first displayed cell still waiting to fill. */
  readonly current: boolean;
  /** Tooltip title with the chunk index or range. */
  readonly indexLabel: string;
  /** Tooltip text for the byte range. */
  readonly byteRangeLabel: string;
  /** Tooltip text for the ack time. */
  readonly ackTimeLabel: string;
}

/** One grouped cell shown after stepping the fill frontier. */
interface DisplayCell {
  /** Zero-based index of the first chunk in the cell. */
  readonly startIndex: number;
  /** Zero-based index of the last chunk in the cell. */
  readonly endIndex: number;
  /** Displayed state of the cell. */
  readonly state: ChunkState;
  /** Ack time when the cell is filled. */
  readonly ackedAt?: string;
  /** Whether the cell is the first displayed cell still waiting to fill. */
  readonly current: boolean;
}

/** One frame emitted while stepping the fill frontier. */
interface StepFrame {
  /** Frontier the frames are stepping toward. */
  readonly target: number;
  /** Milliseconds elapsed since the step began. */
  readonly elapsed: number;
  /** Step window in milliseconds. */
  readonly window: number;
  /** Whether this frame starts a new step. */
  readonly starts: boolean;
}

/** Frontier state carried between stepping frames. */
interface FrontierStep {
  /** Frontier currently displayed in cells. */
  readonly frontier: number;
  /** Frontier at the start of the current step. */
  readonly from: number;
  /** Target frontier of the current step. */
  readonly target: number;
  /** Step window of the current step in milliseconds. */
  readonly window: number;
}

/** Frontier state before the first target arrives. */
const INITIAL_STEP: FrontierStep = { frontier: 0, from: 0, target: 0, window: 1 };

/** Tooltip classes keeping numeric values monospaced and tabular. */
const TOOLTIP_CLASSES =
  '[--ts-chart-tooltip-font:500_var(--text-xs)/var(--text-xs--line-height)_var(--font-mono)] tabular-nums';

/**
 * Builds the title for a chunk cell.
 * @param startIndex First chunk index.
 * @param endIndex Last chunk index.
 * @returns Chunk title or range.
 */
const chunkTitle = (startIndex: number, endIndex: number): string =>
  startIndex === endIndex ? `Chunk ${startIndex}` : `Chunks ${startIndex}-${endIndex}`;

/**
 * Formats the inclusive byte range covered by a chunk cell.
 * @param startIndex First chunk index.
 * @param endIndex Last chunk index.
 * @param chunkBytes Bytes per chunk.
 * @returns Inclusive byte range label.
 */
const byteRange = (startIndex: number, endIndex: number, chunkBytes: number): string => {
  const firstByte = startIndex * chunkBytes;
  const lastByte = (endIndex + 1) * chunkBytes - 1;
  return `${firstByte.toLocaleString()} - ${lastByte.toLocaleString()} B`;
};

/**
 * Chooses the displayed state of a cell at the current fill frontier.
 * @param group Grouped cell from the target chunks.
 * @param index Zero-based index of the cell.
 * @param frontier Number of leading cells already filled.
 * @returns State to display for the cell.
 */
const displayStateOf = (group: ChunkGroup, index: number, frontier: number): ChunkState => {
  if (index < frontier) return 'acked';
  return group.state === 'acked' ? 'queued' : group.state;
};

/**
 * Advances a frontier toward a target across a step window.
 * @param from Frontier at the start of the step.
 * @param target Frontier to reach.
 * @param elapsed Milliseconds since the step began.
 * @param window Step window in milliseconds.
 * @returns Frontier reached at the elapsed time.
 */
const steppedFrontier = (from: number, target: number, elapsed: number, window: number): number => {
  const distance = target - from;
  const ratio = Math.min(1, Math.max(0, elapsed / Math.max(1, window)));
  return distance > 0 ? from + Math.floor(ratio * distance) : target;
};

/**
 * Folds one stepping frame into the frontier state.
 * @param state Frontier state before the frame.
 * @param frame Frame emitted by the stepping stream.
 * @returns Frontier state after the frame.
 */
const nextStep = (state: FrontierStep, frame: StepFrame): FrontierStep => {
  const base = frame.starts
    ? { from: state.frontier, target: frame.target, window: frame.window }
    : state;
  return {
    ...base,
    frontier: steppedFrontier(base.from, base.target, frame.elapsed, base.window),
  };
};

/**
 * Streams animation frames toward a target frontier, jumping straight to it when motion is reduced.
 * @param target Frontier to approach.
 * @param window Step window in milliseconds.
 * @param reducedMotion Whether to skip stepping.
 * @returns Frames covering one step window and ending at the target.
 */
const stepFrames = (
  target: number,
  window: number,
  reducedMotion: boolean,
): Observable<StepFrame> => {
  const span = Math.max(1, window);
  return reducedMotion || target === 0
    ? of({ target, elapsed: span, window: span, starts: true })
    : animationFrames().pipe(
        map(({ elapsed }): StepFrame => ({ target, elapsed, window: span, starts: false })),
        startWith({ target, elapsed: 0, window: span, starts: true }),
        takeWhile(({ elapsed }) => elapsed < span, true),
      );
};

/** Transfer chunk map on the helm chart with legend and tooltip. */
@Component({
  selector: 'app-chunk-map',
  imports: [ChunkLegendComponent, HlmChartImports],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  templateUrl: './chunk-map.component.html',
  styles: `
    @keyframes chunk-filled-in {
      from {
        fill: var(--warning);
        opacity: 0.35;
        transform: scale(0.6);
      }
      to {
        fill: var(--primary);
        opacity: 1;
        transform: scale(1);
      }
    }
    @keyframes chunk-orange-flow {
      0%,
      100% {
        opacity: 1;
        filter: drop-shadow(0 0 2px var(--warning));
      }
      50% {
        opacity: 0.55;
        filter: drop-shadow(0 0 6px var(--warning));
      }
    }
    app-chunk-map g[data-ts-key="chunk-acked"] rect {
      transform-box: fill-box;
      transform-origin: center;
      animation: chunk-filled-in 220ms ease-out;
    }
    app-chunk-map g[data-ts-key="chunk-orange"] rect {
      filter: drop-shadow(0 0 3px var(--warning));
      animation: chunk-orange-flow 960ms ease-in-out infinite;
    }
    app-chunk-map g[data-ts-key="chunk-orange"] rect:nth-child(16n+1) {
      animation-delay: -960ms;
    }
    app-chunk-map g[data-ts-key="chunk-orange"] rect:nth-child(16n+2) {
      animation-delay: -900ms;
    }
    app-chunk-map g[data-ts-key="chunk-orange"] rect:nth-child(16n+3) {
      animation-delay: -840ms;
    }
    app-chunk-map g[data-ts-key="chunk-orange"] rect:nth-child(16n+4) {
      animation-delay: -780ms;
    }
    app-chunk-map g[data-ts-key="chunk-orange"] rect:nth-child(16n+5) {
      animation-delay: -720ms;
    }
    app-chunk-map g[data-ts-key="chunk-orange"] rect:nth-child(16n+6) {
      animation-delay: -660ms;
    }
    app-chunk-map g[data-ts-key="chunk-orange"] rect:nth-child(16n+7) {
      animation-delay: -600ms;
    }
    app-chunk-map g[data-ts-key="chunk-orange"] rect:nth-child(16n+8) {
      animation-delay: -540ms;
    }
    app-chunk-map g[data-ts-key="chunk-orange"] rect:nth-child(16n+9) {
      animation-delay: -480ms;
    }
    app-chunk-map g[data-ts-key="chunk-orange"] rect:nth-child(16n+10) {
      animation-delay: -420ms;
    }
    app-chunk-map g[data-ts-key="chunk-orange"] rect:nth-child(16n+11) {
      animation-delay: -360ms;
    }
    app-chunk-map g[data-ts-key="chunk-orange"] rect:nth-child(16n+12) {
      animation-delay: -300ms;
    }
    app-chunk-map g[data-ts-key="chunk-orange"] rect:nth-child(16n+13) {
      animation-delay: -240ms;
    }
    app-chunk-map g[data-ts-key="chunk-orange"] rect:nth-child(16n+14) {
      animation-delay: -180ms;
    }
    app-chunk-map g[data-ts-key="chunk-orange"] rect:nth-child(16n+15) {
      animation-delay: -120ms;
    }
    app-chunk-map g[data-ts-key="chunk-orange"] rect:nth-child(16n+16) {
      animation-delay: -60ms;
    }
    @media (prefers-reduced-motion: reduce) {
      app-chunk-map g[data-ts-key="chunk-acked"] rect,
      app-chunk-map g[data-ts-key="chunk-orange"] rect {
        animation: none;
      }
    }
  `,
})
export class ChunkMapComponent {
  /** Chunk states in transfer order. */
  readonly chunks = input.required<readonly ChunkCell[]>();
  /** Number of cells per row. */
  readonly columns = input(64);
  /** Number of chunks collapsed into each cell. */
  readonly chunksPerCell = input(1);
  /** Bytes covered by one chunk. */
  readonly chunkBytes = input.required<number>();
  /** Where the legend sits relative to the chart. */
  readonly legend = input<'top' | 'bottom' | 'none'>('top');
  /** Height of one map row in pixels. */
  readonly rowHeight = input(12);
  /** Milliseconds over which pending cell fills are spread. */
  readonly stepWindow = input(1000);

  /** Effective column count. */
  private readonly columnCount = computed(() => Math.max(1, Math.trunc(this.columns())));
  /** Grouped cells in transfer order. */
  private readonly groups = computed(() =>
    groupChunks(this.chunks(), Math.max(1, Math.trunc(this.chunksPerCell()))),
  );
  /** Frontier the displayed cells step toward. */
  private readonly targetFrontier = computed(
    () => currentChunk(this.groups()) ?? this.groups().length,
  );
  /** Whether the visitor prefers reduced motion. */
  private readonly reducedMotion = mediaQuery('(prefers-reduced-motion: reduce)');
  /** Frontier displayed while stepping toward each target. */
  private readonly displayedFrontier = toSignal(
    combineLatest([
      toObservable(this.targetFrontier),
      toObservable(this.stepWindow),
      toObservable(this.reducedMotion),
    ]).pipe(
      switchMap(([target, window, reduced]) => stepFrames(target, window, reduced)),
      scan(nextStep, INITIAL_STEP),
      map(({ frontier }) => frontier),
      distinctUntilChanged(),
    ),
    { initialValue: 0 },
  );
  /** Grouped cells with their displayed states. */
  private readonly displayedCells = computed<readonly DisplayCell[]>(() => {
    const groups = this.groups();
    const frontier = this.displayedFrontier();
    const cells = groups.map((group, index): DisplayCell => {
      const state = displayStateOf(group, index, frontier);
      const ackedAt = state === 'acked' ? group.ackedAt : undefined;
      return {
        startIndex: group.startIndex,
        endIndex: group.endIndex,
        state,
        current: false,
        ...(ackedAt === undefined ? {} : { ackedAt }),
      };
    });
    const current = currentChunk(cells);
    return cells.map((cell, index) => ({ ...cell, current: index === current }));
  });
  /** Number of grid rows. */
  private readonly rowCount = computed(() => Math.ceil(this.groups().length / this.columnCount()));
  /** Whether any cell failed. */
  protected readonly hasFailed = computed(() =>
    this.groups().some((group) => group.state === 'failed'),
  );
  /** Chart options for the displayed cells. */
  protected readonly chartOptions = computed<ChartOptions<ChunkDatum, number, number> | undefined>(
    () => {
      const cells = this.displayedCells();
      if (cells.length === 0) return undefined;
      const columns = this.columnCount();
      const rows = this.rowCount();
      const bytesPerChunk = this.chunkBytes();
      const data = cells.map(
        (cell, index): ChunkDatum => ({
          column: index % columns,
          row: Math.floor(index / columns),
          startIndex: cell.startIndex,
          state: cell.state,
          current: cell.current,
          indexLabel: chunkTitle(cell.startIndex, cell.endIndex),
          byteRangeLabel: byteRange(cell.startIndex, cell.endIndex, bytesPerChunk),
          ackTimeLabel: cell.ackedAt ?? '-',
        }),
      );
      const columnDomain = Array.from({ length: columns }, (_, index) => index);
      const rowDomain = Array.from({ length: rows }, (_, index) => index);
      const definition = defineChart(
        {
          theme: HLM_CHART_THEME,
          guides: false,
          margin: 0,
          marks: [
            cell(
              data.filter((datum) => datum.state === 'acked'),
              {
                id: 'chunk-acked',
                x: 'column',
                y: 'row',
                key: (datum) => datum.startIndex,
                fill: 'var(--primary)',
                radius: 2,
                inset: 1,
              },
            ),
            cell(
              data.filter((datum) => datum.state === 'queued' && !datum.current),
              {
                id: 'chunk-queued',
                x: 'column',
                y: 'row',
                key: (datum) => datum.startIndex,
                fill: 'var(--muted-foreground)',
                fillOpacity: 0.35,
                radius: 2,
                inset: 1,
              },
            ),
            cell(
              data.filter((datum) => datum.state === 'failed'),
              {
                id: 'chunk-failed',
                x: 'column',
                y: 'row',
                key: (datum) => datum.startIndex,
                fill: 'var(--destructive)',
                radius: 2,
                inset: 1,
              },
            ),
            cell(
              data.filter(
                (datum) =>
                  datum.state === 'in-flight' || (datum.current && datum.state !== 'failed'),
              ),
              {
                id: 'chunk-orange',
                x: 'column',
                y: 'row',
                key: (datum) => datum.startIndex,
                fill: 'var(--warning)',
                radius: 2,
                inset: 1,
              },
            ),
          ],
          scales: {
            x: {
              scale: () => scaleBand<number>().domain(columnDomain),
              axis: false,
              grid: false,
            },
            y: {
              scale: () => scaleBand<number>().domain(rowDomain),
              axis: false,
              grid: false,
            },
          },
        },
        {
          tooltip: hlmChartTooltip<ChunkDatum, number, number>({
            content: (points) => {
              const [point] = points;
              if (point === undefined) return { rows: [] };
              const datum = point.datum;
              return {
                title: datum.indexLabel,
                rows: [
                  { label: 'Byte range', value: datum.byteRangeLabel },
                  { label: 'Ack time', value: datum.ackTimeLabel },
                ],
              };
            },
            className: TOOLTIP_CLASSES,
            motion: false,
          }),
        },
      );
      return {
        definition,
        ariaLabel: 'Chunk map',
        height: rows * this.rowHeight(),
      };
    },
  );
}
