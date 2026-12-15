import type { SessionEvent } from '@web/core/types/session-event.type';

/** One protocol event stored with its sequence id and clock reading. */
export interface SessionLogEntry {
  /** Monotonic id assigned when the event was recorded. */
  readonly id: number;
  /** When the event was recorded, in milliseconds since the epoch. */
  readonly at: number;
  /** Event that was recorded. */
  readonly event: SessionEvent;
}
