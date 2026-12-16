import type { KeyValueItem } from '@web/shared/components/redesign/key-value-list/key-value-item.interface';
import type { SessionStatusView } from './session-status-view.interface';

/** Session rows, status, live flag and Preflight visibility a flow hands the side column. */
export interface SessionColumnView {
  /** Fixed session rows per flow, with `--` for values not known yet. */
  readonly rows: readonly KeyValueItem[];
  /** Status shown on the mobile session bar. */
  readonly status: SessionStatusView;
  /** Whether the Log card shows its live badge. */
  readonly live: boolean;
  /** Whether the Preflight card is shown. */
  readonly preflight: boolean;
}
