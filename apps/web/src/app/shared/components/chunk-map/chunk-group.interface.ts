import type { ChunkCell } from './chunk-cell.interface';

/** Consecutive chunks collapsed into one map cell. */
export interface ChunkGroup {
  /** Zero-based index of the first chunk in the group. */
  readonly startIndex: number;
  /** Zero-based index of the last chunk in the group. */
  readonly endIndex: number;
  /** Worst chunk state in the group. */
  readonly state: ChunkCell['state'];
  /** Ack time of the last chunk when the whole group is acked. */
  readonly ackedAt?: string;
}
