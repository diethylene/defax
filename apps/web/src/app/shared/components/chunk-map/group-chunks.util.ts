import type { ChunkCell } from './chunk-cell.interface';
import type { ChunkGroup } from './chunk-group.interface';

/** Rank of each chunk state, worst last. */
const STATE_RANK = {
  acked: 0,
  queued: 1,
  'in-flight': 2,
  failed: 3,
} satisfies Record<ChunkCell['state'], number>;

/**
 * Picks the worst state in a non-empty slice of chunks.
 * @param chunks Chunk states in one cell.
 * @returns Worst state present.
 */
const worstState = (chunks: readonly ChunkCell[]): ChunkCell['state'] =>
  chunks.reduce<ChunkCell['state']>(
    (worst, chunk) => (STATE_RANK[chunk.state] > STATE_RANK[worst] ? chunk.state : worst),
    'acked',
  );

/**
 * Groups consecutive chunks into cells, keeping the worst state per cell.
 * @param chunks Chunk states in transfer order.
 * @param chunksPerCell Number of chunks represented by one cell.
 * @returns Grouped cells covering every chunk.
 */
export const groupChunks = (
  chunks: readonly ChunkCell[],
  chunksPerCell: number,
): readonly ChunkGroup[] => {
  const size = Math.max(1, Math.trunc(chunksPerCell));
  const groupCount = Math.ceil(chunks.length / size);
  return Array.from({ length: groupCount }, (_, groupIndex) => {
    const startIndex = groupIndex * size;
    const slice = chunks.slice(startIndex, startIndex + size);
    const state = worstState(slice);
    const last = slice[slice.length - 1];
    return {
      startIndex,
      endIndex: startIndex + slice.length - 1,
      state,
      ...(state === 'acked' && last?.ackedAt !== undefined ? { ackedAt: last.ackedAt } : {}),
    };
  });
};
