import type { KeyValueItem } from '@web/shared/components/redesign/key-value-list/key-value-item.interface';

/** Session card rows, live flag and Preflight visibility a flow hands the side column. */
export interface SessionColumnView {
  /** Fixed session rows per flow, with `--` for values not known yet. */
  readonly rows: readonly KeyValueItem[];
  /** Whether the Log card shows its live badge. */
  readonly live: boolean;
  /** Whether the Preflight card is shown. */
  readonly preflight: boolean;
}
