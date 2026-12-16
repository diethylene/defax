import type { StatusTone } from '@web/shared/types/status-tone.type';

/** Status label, dot tone and pulse flag shown on the session bar. */
export interface SessionStatusView {
  /** State label shown on the session bar. */
  readonly label: string;
  /** Semantic tone of the status dot. */
  readonly tone: StatusTone;
  /** Whether the status dot pulses while live. */
  readonly pulse: boolean;
}
