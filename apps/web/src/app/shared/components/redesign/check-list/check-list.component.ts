import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import type { StatusTone } from '../../../types/status-tone.type';

/** Icon colour class per tone, with neutral as the default muted icon. */
const TONE_CLASSES = {
  neutral: 'text-muted-foreground',
  success: 'text-success',
  warning: 'text-warning',
  muted: 'text-muted-foreground',
  destructive: 'text-destructive',
} satisfies Record<StatusTone | 'neutral', string>;

/** List of statements with a leading icon supplied by the caller. */
@Component({
  selector: 'app-check-list',
  imports: [NgIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <ul class="m-0 list-none space-y-2 p-0">
      @for (item of items(); track $index) {
        <li class="flex items-start gap-2.5 text-sm text-foreground">
          <span [class]="iconClass()" aria-hidden="true">
            <ng-icon [name]="icon()" size="16" />
          </span>
          <span class="min-w-0">{{ item }}</span>
        </li>
      }
    </ul>
  `,
})
export class CheckListComponent {
  /** Statements shown in order. */
  readonly items = input.required<readonly string[]>();
  /** Registered icon name shown on every line. */
  readonly icon = input.required<string>();
  /** Semantic tone colouring the leading icon. */
  readonly tone = input<StatusTone | 'neutral'>('neutral');

  /** Leading icon slot classes for the selected tone. */
  protected readonly iconClass = computed(
    () =>
      `mt-0.5 inline-flex size-4 shrink-0 items-center justify-center ${TONE_CLASSES[this.tone()]}`,
  );
}
