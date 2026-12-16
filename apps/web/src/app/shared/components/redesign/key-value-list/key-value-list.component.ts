import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCheck } from '@ng-icons/lucide';
import type { StatusTone } from '../../../types/status-tone.type';
import { staggerDelayMs } from '../../../utils/stagger-delay-ms.util';
import type { KeyValueItem } from './key-value-item.interface';

/** Supported layouts for the key-value rows. */
type KeyValueLayout = 'justified' | 'grid' | 'leaders';

/** Row layout classes per layout. */
const ROW_CLASSES = {
  justified: 'flex items-baseline justify-between gap-4',
  grid: 'grid grid-cols-[72px_1fr] items-baseline gap-3',
  leaders: 'flex items-baseline gap-2',
} satisfies Record<KeyValueLayout, string>;

/** Value alignment classes per layout. */
const VALUE_ALIGNMENT = {
  justified: 'justify-end text-right',
  grid: '',
  leaders: '',
} satisfies Record<KeyValueLayout, string>;

/** Shared row classes with the hover background and short colour transition. */
const ROW_BASE =
  'rounded-md px-1 py-1.5 transition-colors duration-150 ease-out hover:bg-muted/50 motion-reduce:transition-none';

/** Row classes for a layout, with the entrance animation when stagger is on. */
const rowClasses = (layout: KeyValueLayout, stagger: boolean): string => {
  const classes = `${ROW_BASE} ${ROW_CLASSES[layout]}`;
  if (stagger) return `${classes} row-enter`;
  return classes;
};

/** Entrance delay for a row at an index, or null when stagger is off. */
const rowDelay = (stagger: boolean, index: number): number | null => {
  if (stagger) return staggerDelayMs(index);
  return null;
};

/** Value colour class per tone, with neutral as the default foreground. */
const TONE_CLASSES = {
  neutral: 'text-foreground',
  success: 'text-success',
  warning: 'text-warning',
  muted: 'text-muted-foreground',
  destructive: 'text-destructive',
} satisfies Record<StatusTone | 'neutral', string>;

/** One key-value row prepared for rendering. */
interface KeyValueRow {
  /** Row label. */
  readonly label: string;
  /** Row value. */
  readonly value: string;
  /** Classes for the row element. */
  readonly rowClass: string;
  /** Classes for the value element. */
  readonly valueClass: string;
  /** Whether a confirmation check follows the value. */
  readonly check: boolean;
  /** Animation delay in milliseconds, or null when stagger is off. */
  readonly delay: number | null;
}

/** Label and value rows in justified, grid, or leader layouts. */
@Component({
  selector: 'app-key-value-list',
  imports: [NgIcon],
  providers: [provideIcons({ lucideCheck })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  templateUrl: './key-value-list.component.html',
})
export class KeyValueListComponent {
  /** Rows to render. */
  readonly items = input.required<readonly KeyValueItem[]>();
  /** Row layout. */
  readonly layout = input<KeyValueLayout>('justified');
  /** Whether rows appear one after another. */
  readonly stagger = input(false);

  /** Rows prepared with layout, tone, and stagger classes. */
  protected readonly rows = computed<readonly KeyValueRow[]>(() => {
    const layout = this.layout();
    const stagger = this.stagger();
    return this.items().map((item, index) => ({
      label: item.label,
      value: item.value,
      rowClass: rowClasses(layout, stagger),
      valueClass: `flex min-w-0 items-center gap-1.5 font-mono text-[13px] tabular-nums ${VALUE_ALIGNMENT[layout]} ${TONE_CLASSES[item.tone ?? 'neutral']}`,
      check: item.check === true,
      delay: rowDelay(stagger, index),
    }));
  });
}
