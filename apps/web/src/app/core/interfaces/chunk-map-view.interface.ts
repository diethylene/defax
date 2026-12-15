import type { ChunkCell } from '@web/shared/components/redesign/chunk-map/chunk-cell.interface';

/** Counts and cells describing how far a transfer has progressed. */
export interface ChunkMapView {
  /** Bytes per chunk the map counts in. */
  readonly chunkBytes: number;
  /** Total number of chunks in the file. */
  readonly totalChunks: number;
  /** Chunks fully out of the send buffer. */
  readonly acked: number;
  /** Chunks sent but still partly in the send buffer. */
  readonly inFlight: number;
  /** Chunks not yet sent. */
  readonly queued: number;
  /** One cell per chunk in index order. */
  readonly cells: readonly ChunkCell[];
}
