import type { ChunkCell } from './chunk-cell.interface';

/**
 * Finds the index of the first displayed cell that is not acked.
 * @param cells Displayed cells in transfer order.
 * @returns Zero-based index of the first non-acked cell, or undefined when every cell is acked.
 */
export const currentChunk = (cells: readonly ChunkCell[]): number | undefined => {
  const index = cells.findIndex((cell) => cell.state !== 'acked');
  return { true: undefined, false: index }[`${index === -1}`];
};
