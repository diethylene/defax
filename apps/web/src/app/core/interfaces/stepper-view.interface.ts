/** Labels and position for a read-only flow stepper. */
export interface StepperView {
  /** Step labels in order. */
  readonly steps: readonly string[];
  /** Current step, one-based; past the end marks every step done. */
  readonly current: number;
}
