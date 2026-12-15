import type { StatusTone } from '../../../types/status-tone.type';

/** One label/value row in a key-value list. */
export interface KeyValueItem {
  /** Row label. */
  readonly label: string;
  /** Row value. */
  readonly value: string;
  /** Semantic tone colouring the value. */
  readonly tone?: StatusTone;
  /** Whether a green confirmation check follows the value. */
  readonly check?: boolean;
}
