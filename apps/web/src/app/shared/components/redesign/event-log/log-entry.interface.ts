import type { StatusTone } from '../../../types/status-tone.type';

/** One timestamped line in an event log. */
export interface LogEntry {
  /** Stable identifier used to track the row. */
  readonly id: string;
  /** Timestamp label shown before the text. */
  readonly time: string;
  /** Event description. */
  readonly text: string;
  /** Semantic tone colouring the status dot. */
  readonly tone: StatusTone;
}
