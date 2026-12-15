import type { StatusTone } from '@web/shared/types/status-tone.type';

/** What the header shows for the signaling server. */
export interface SignalingBadgeView {
  /** Dot and badge tone. */
  readonly tone: StatusTone;
  /** Whether the dot pulses. */
  readonly pulse: boolean;
  /** Badge text, also the dot's aria-label on phones. */
  readonly label: string;
}
