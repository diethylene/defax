import { ChangeDetectionStrategy, Component, computed, input, linkedSignal } from '@angular/core';
import { rowEnter } from '../../../utils/row-enter.util';
import { staggerDelayMs } from '../../../utils/stagger-delay-ms.util';
import { StatusDotComponent } from '../status-dot/status-dot.component';
import type { LogEntry } from './log-entry.interface';

/** Row classes shared by every event row. */
const ROW_BASE = 'grid grid-cols-[8px_12ch_1fr] items-center gap-2';

/** Maximum number of stagger steps for entries new in one update. */
const MAX_STAGGER_STEPS = 10;

/** Delays in milliseconds keyed by entry id. */
type EntryDelays = ReadonlyMap<string, number>;

/** No delays before the first render. */
const EMPTY_DELAYS: EntryDelays = new Map();

/** One event-log row prepared with its entrance animation. */
interface EventLogRow {
  /** Log entry for the row. */
  readonly entry: LogEntry;
  /** Classes for the row element. */
  readonly rowClass: string;
  /** Animation delay in milliseconds, absent when stagger is off. */
  readonly delay: number | undefined;
}

/**
 * Delay for the nth entry new in one update, capped at the step limit.
 * @param newIndex Position of the entry among those new in one update.
 * @returns Delay in milliseconds.
 */
const newEntryDelayMs = (newIndex: number): number =>
  staggerDelayMs(Math.min(newIndex, MAX_STAGGER_STEPS));

/**
 * Delays for current entries, carrying earlier entries' delays forward.
 * @param entries Entries shown, in display order.
 * @param previous Delays from the previous entries.
 * @returns Delays in milliseconds keyed by entry id.
 */
const entryDelays = (entries: readonly LogEntry[], previous: EntryDelays): EntryDelays => {
  const currentIds = new Set(entries.map((entry) => entry.id));
  const kept = [...previous].filter(([id]) => currentIds.has(id));
  const added = entries
    .filter((entry) => !previous.has(entry.id))
    .map((entry, index) => [entry.id, newEntryDelayMs(index)] as const);
  return new Map([...kept, ...added]);
};

/** Ordered list of timestamped events with a toned status dot. */
@Component({
  selector: 'app-event-log',
  imports: [StatusDotComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <ol
      [attr.aria-label]="label()"
      class="m-0 list-none space-y-1.5 p-0 font-mono text-xs tabular-nums"
    >
      @for (row of rows(); track row.entry.id) {
        <li [class]="row.rowClass" [style.animation-delay.ms]="row.delay">
          <app-status-dot [tone]="row.entry.tone" />
          <span class="text-muted-foreground">{{ row.entry.time }}</span>
          <span class="min-w-0 text-foreground">{{ row.entry.text }}</span>
        </li>
      }
    </ol>
  `,
})
export class EventLogComponent {
  /** Entries to show, in display order. */
  readonly entries = input.required<readonly LogEntry[]>();
  /** Accessible label of the event list. */
  readonly label = input('Event log');
  /** Whether rows enter one after another. */
  readonly stagger = input(false);

  /** Entrance delays in milliseconds keyed by entry id, kept across updates. */
  protected readonly delays = linkedSignal<readonly LogEntry[], EntryDelays>({
    source: () => this.entries(),
    computation: (entries, previous) => entryDelays(entries, previous?.value ?? EMPTY_DELAYS),
  });

  /** Rows prepared with their entrance animation. */
  protected readonly rows = computed<readonly EventLogRow[]>(() => {
    const stagger = this.stagger();
    const delays = this.delays();
    return this.entries().map((entry) => ({
      entry,
      ...rowEnter(ROW_BASE, stagger, delays.get(entry.id) ?? 0),
    }));
  });
}
