import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { StatusDotComponent } from '../status-dot/status-dot.component';
import type { LogEntry } from './log-entry.interface';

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
      @for (entry of entries(); track entry.id) {
        <li class="grid grid-cols-[8px_12ch_1fr] items-center gap-2">
          <app-status-dot [tone]="entry.tone" />
          <span class="text-muted-foreground">{{ entry.time }}</span>
          <span class="min-w-0 text-foreground">{{ entry.text }}</span>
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
}
