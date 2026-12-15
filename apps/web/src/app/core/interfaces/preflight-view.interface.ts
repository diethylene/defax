import type { KeyValueItem } from '@web/shared/components/redesign/key-value-list/key-value-item.interface';

/** Preflight card rows and passing-row counts for its badge. */
export interface PreflightView {
  /** Preflight rows in display order. */
  readonly rows: readonly KeyValueItem[];
  /** Number of rows that pass. */
  readonly passed: number;
  /** Total number of preflight rows. */
  readonly total: number;
}
