/** One minute in milliseconds. */
const MINUTE_MS = 60_000;
/** One hour in milliseconds. */
const HOUR_MS = 60 * MINUTE_MS;
/** One day in milliseconds. */
const DAY_MS = 24 * HOUR_MS;

/** One whole unit the formatter can count. */
interface RelativeUnit {
  /** Length of one unit in milliseconds. */
  readonly ms: number;
  /** Name for a count of one. */
  readonly singular: string;
  /** Name for a count of more than one. */
  readonly plural: string;
}

/** Units from largest to smallest; the first one the elapsed span reaches wins. */
const UNITS: readonly RelativeUnit[] = [
  { ms: DAY_MS, singular: 'day', plural: 'days' },
  { ms: HOUR_MS, singular: 'hour', plural: 'hours' },
  { ms: MINUTE_MS, singular: 'minute', plural: 'minutes' },
];

/**
 * Describes how long ago a moment was, in whole units.
 * @param nowMs Current time in milliseconds since the epoch.
 * @param thenMs Moment in milliseconds since the epoch.
 * @return "just now" under a minute, else "N unit(s) ago".
 */
export const relativeTime = (nowMs: number, thenMs: number): string => {
  const elapsedMs = Math.max(0, nowMs - thenMs);
  const unit = UNITS.find((candidate) => elapsedMs >= candidate.ms);
  if (!unit) return 'just now';
  const count = Math.floor(elapsedMs / unit.ms);
  const name = count === 1 ? unit.singular : unit.plural;
  return `${count} ${name} ago`;
};
