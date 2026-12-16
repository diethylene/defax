import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  ViewEncapsulation,
} from '@angular/core';
import { HLM_CHART_THEME, HlmChartImports, hlmChartTooltip } from '@spartan-ng/helm/chart';
import type { ChartOptions } from '@tanstack/angular-charts';
import { cell, defineChart } from '@tanstack/charts';
import { scaleBand } from '@tanstack/charts/scales/band';
import { ChunkLegendComponent } from '../chunk-legend/chunk-legend.component';
import type { ChunkCell } from './chunk-cell.interface';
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
  /** Tooltip title with the chunk index or range. */
  readonly indexLabel: string;
  /** Tooltip text for the byte range. */
  readonly byteRangeLabel: string;
  /** Tooltip text for the ack time. */
  readonly ackTimeLabel: string;
}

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

/** Transfer chunk map on the helm chart with legend and tooltip. */
@Component({
  selector: 'app-chunk-map',
  imports: [ChunkLegendComponent, HlmChartImports],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  templateUrl: './chunk-map.component.html',
  styles: `
    @keyframes chunk-in-flight-pulse {
      0%,
      100% {
        opacity: 1;
      }
      50% {
        opacity: 0.45;
      }
    }
    app-chunk-map rect.ts-chart__rect[data-ts-key^="chunk-in-flight:"] {
      animation: chunk-in-flight-pulse 1.4s ease-in-out infinite;
    }
    @media (prefers-reduced-motion: reduce) {
      app-chunk-map rect.ts-chart__rect[data-ts-key^="chunk-in-flight:"] {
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

  /** Effective column count. */
  private readonly columnCount = computed(() => Math.max(1, Math.trunc(this.columns())));
  /** Grouped cells in transfer order. */
  private readonly groups = computed(() =>
    groupChunks(this.chunks(), Math.max(1, Math.trunc(this.chunksPerCell()))),
  );
  /** Number of grid rows. */
  private readonly rowCount = computed(() => Math.ceil(this.groups().length / this.columnCount()));
  /** Whether any cell failed. */
  protected readonly hasFailed = computed(() =>
    this.groups().some((group) => group.state === 'failed'),
  );
  /** Chart options for the current chunks. */
  protected readonly chartOptions = computed<ChartOptions<ChunkDatum, number, number> | undefined>(
    () => {
      const groups = this.groups();
      if (groups.length === 0) return undefined;
      const columns = this.columnCount();
      const rows = this.rowCount();
      const bytesPerChunk = this.chunkBytes();
      const data = groups.map(
        (group, index): ChunkDatum => ({
          column: index % columns,
          row: Math.floor(index / columns),
          startIndex: group.startIndex,
          state: group.state,
          indexLabel: chunkTitle(group.startIndex, group.endIndex),
          byteRangeLabel: byteRange(group.startIndex, group.endIndex, bytesPerChunk),
          ackTimeLabel: group.ackedAt ?? '-',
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
              data.filter((datum) => datum.state === 'queued'),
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
              data.filter((datum) => datum.state === 'in-flight'),
              {
                id: 'chunk-in-flight',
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
