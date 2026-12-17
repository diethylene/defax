/** One progress sample of the running transfer. */
export interface SpeedSample {
  /** Clock reading of the sample, in epoch milliseconds. */
  readonly at: number;
  /** Bytes moved when the sample was taken. */
  readonly transferred: number;
  /** Bytes per second since the sample before it. */
  readonly speed: number;
}
