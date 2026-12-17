/**
 * Computes how many items each cell shows so the items fit the available cells.
 * @param count Number of items to display.
 * @param capacity Number of cells available.
 * @returns Items per cell, at least one.
 */
export const cellsFor = (count: number, capacity: number): number =>
  Math.max(1, Math.ceil(count / capacity));
