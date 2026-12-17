/** One numbered step in a step list. */
export interface StepItem {
  /** Short step title. */
  readonly title: string;
  /** One-line explanation under the title. */
  readonly description: string;
  /** Short right-aligned text shown in the rows variant. */
  readonly hint?: string;
}
