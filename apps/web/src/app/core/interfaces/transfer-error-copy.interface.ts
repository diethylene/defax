/** User-facing text for one transfer failure. */
export interface TransferErrorCopy {
  /** Short statement of what went wrong. */
  readonly message: string;
  /** One-line explanation and what to do next. */
  readonly detail: string;
}
