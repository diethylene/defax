/** One sparkline sample positioned by its sequence index. */
export interface SparkSample {
  /** Zero-based sample index. */
  readonly index: number;
  /** Sample value. */
  readonly value: number;
}
