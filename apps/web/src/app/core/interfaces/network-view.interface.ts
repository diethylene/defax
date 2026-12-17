import type { KeyValueItem } from '@web/shared/components/redesign/key-value-list/key-value-item.interface';
import type { StatusTone } from '@web/shared/types/status-tone.type';

/** Your Network card on the Help page. */
export interface NetworkView {
  /** Badge tone for the readiness. */
  readonly tone: StatusTone;
  /** Badge text: Checking, Direct Possible, Relay Required, Offline. */
  readonly badge: string;
  /** One-line verdict for the readiness. */
  readonly heading: string;
  /** Sentence under the verdict. */
  readonly subheading: string;
  /** Check rows shown as a key/value list. */
  readonly rows: readonly KeyValueItem[];
  /** When the last self-check finished, or undefined before the first. */
  readonly checkedAt: number | undefined;
}
