import type { IceStatEntry } from '../models/ice-stat-entry.model';

/** Whether an entry is a candidate pair. */
const isPair = (entry: IceStatEntry): boolean => entry.type === 'candidate-pair';

/** Whether a pair was selected or nominated as the one in use. */
const isChosen = (entry: IceStatEntry): boolean =>
  entry.selected === true || entry.nominated === true;

/**
 * Picks the candidate pair carrying the connection's traffic.
 * @param entries Parsed stats entries.
 * @returns The selected pair, else the nominated pair, else undefined.
 */
export const chosenPair = (entries: readonly IceStatEntry[]): IceStatEntry | undefined => {
  const pairs = entries.filter(isPair);
  return pairs.find((pair) => pair.selected === true) ?? pairs.find(isChosen);
};
