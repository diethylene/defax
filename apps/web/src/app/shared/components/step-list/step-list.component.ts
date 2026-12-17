import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { HlmBadge } from '@spartan-ng/helm/badge';
import { HlmCard, HlmCardDescription, HlmCardTitle } from '@spartan-ng/helm/card';
import type { StepItem } from './step-item.interface';

/** Supported layouts for the numbered steps. */
type StepListVariant = 'inline' | 'card' | 'rows';

/** One step prepared with its display number. */
interface StepRow {
  /** One-based step number. */
  readonly number: number;
  /** Step title. */
  readonly title: string;
  /** Step description. */
  readonly description: string;
  /** Short hint shown at the end of the row, when present. */
  readonly hint: string | undefined;
}

/** Numbered steps shown inline, as cards, or as separated rows. */
@Component({
  selector: 'app-step-list',
  imports: [HlmBadge, HlmCard, HlmCardDescription, HlmCardTitle],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  templateUrl: './step-list.component.html',
})
export class StepListComponent {
  /** Steps to show in order. */
  readonly steps = input.required<readonly StepItem[]>();
  /** Layout of the step list. */
  readonly variant = input<StepListVariant>('inline');

  /** Steps prepared with their display numbers. */
  protected readonly rows = computed<readonly StepRow[]>(() =>
    this.steps().map((step, index) => ({
      number: index + 1,
      title: step.title,
      description: step.description,
      hint: step.hint,
    })),
  );
}
