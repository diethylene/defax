/** State of one file chunk in the transfer map. */
export interface ChunkCell {
  /** Chunk state in the transfer lifecycle. */
  readonly state: 'acked' | 'in-flight' | 'queued' | 'failed';
  /** Time the chunk was acknowledged, when known. */
  readonly ackedAt?: string;
}
