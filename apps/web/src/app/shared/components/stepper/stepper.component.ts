import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCheck } from '@ng-icons/lucide';

/** Visual state of one stepper step. */
type StepState = 'done' | 'current' | 'upcoming';

/** One step prepared for rendering. */
interface StepView {
  /** Step label. */
  readonly label: string;
  /** One-based position in the stepper. */
  readonly position: number;
  /** Visual state of the step. */
  readonly state: StepState;
  /** Whether the bar segment is filled. */
  readonly filled: boolean;
  /** Value for the current-step ARIA attribute. */
  readonly ariaCurrent: 'step' | undefined;
  /** Classes for the numbered circle. */
  readonly circleClass: string;
  /** Classes for the step label. */
  readonly labelClass: string;
  /** Classes for the connecting line after the step. */
  readonly lineClass: string;
}

/** Base classes shared by every step circle. */
const BASE_CIRCLE =
  'flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-medium tabular-nums transition-colors duration-150 ease-out motion-reduce:transition-none';

/** Circle tone classes per step state. */
const CIRCLE_TONES = {
  done: 'border-primary bg-primary text-primary-foreground',
  current: 'border-foreground bg-background text-foreground',
  upcoming: 'border-border bg-background text-muted-foreground',
} satisfies Record<StepState, string>;

/** Label tone classes per step state. */
const LABEL_TONES = {
  done: 'text-foreground',
  current: 'text-foreground',
  upcoming: 'text-muted-foreground',
} satisfies Record<StepState, string>;

/** Line tone classes per step state. */
const LINE_TONES = {
  done: 'bg-primary',
  current: 'bg-border',
  upcoming: 'bg-border',
} satisfies Record<StepState, string>;

/** Whether a step fills its bar segment. */
const FILLED = {
  done: true,
  current: true,
  upcoming: false,
} satisfies Record<StepState, boolean>;

/**
 * Resolves the visual state of a step.
 * @param position One-based step position.
 * @param current Effective current position.
 * @returns Visual state for the step.
 */
const stepState = (position: number, current: number): StepState => {
  if (position < current) return 'done';
  if (position === current) return 'current';
  return 'upcoming';
};

/** Read-only progress stepper with circle-and-line and segment-bar variants. */
@Component({
  selector: 'app-stepper',
  imports: [NgIcon],
  providers: [provideIcons({ lucideCheck })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block w-full' },
  templateUrl: './stepper.component.html',
})
export class StepperComponent {
  /** Step labels in display order. */
  readonly steps = input.required<readonly string[]>();
  /** Current step, one-based; a value past the end marks every step done. */
  readonly current = input.required<number>();
  /** Presentation variant. */
  readonly variant = input<'circles' | 'bar'>('circles');

  /** Total number of steps. */
  protected readonly total = computed(() => this.steps().length);
  /** Current position clamped to the step range. */
  protected readonly currentPosition = computed(() =>
    Math.min(Math.max(1, Math.trunc(this.current())), Math.max(1, this.total())),
  );
  /** Whether every step is done. */
  private readonly allDone = computed(() => this.current() > this.total());
  /** Effective current position used for step states. */
  private readonly stateCurrent = computed(() =>
    this.allDone() ? this.total() + 1 : this.currentPosition(),
  );
  /** Steps prepared with state and classes. */
  protected readonly stepViews = computed<readonly StepView[]>(() =>
    this.steps().map((label, index) => {
      const position = index + 1;
      const state = stepState(position, this.stateCurrent());
      return {
        label,
        position,
        state,
        filled: FILLED[state],
        ariaCurrent: state === 'current' ? 'step' : undefined,
        circleClass: `${BASE_CIRCLE} ${CIRCLE_TONES[state]}`,
        labelClass: `truncate text-sm font-medium transition-colors duration-150 ease-out motion-reduce:transition-none ${LABEL_TONES[state]}`,
        lineClass: `mx-2 h-px min-w-3 flex-1 transition-colors duration-150 ease-out motion-reduce:transition-none ${LINE_TONES[state]}`,
      };
    }),
  );
  /** Label of the current step in the bar variant. */
  protected readonly activeLabel = computed(
    () => this.stepViews()[this.currentPosition() - 1]?.label ?? '',
  );
  /** Position summary text. */
  protected readonly stepSummary = computed(
    () => `Step ${this.currentPosition()} of ${this.total()}`,
  );
}
