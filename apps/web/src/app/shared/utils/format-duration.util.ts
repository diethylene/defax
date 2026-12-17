import type { DurationStyle } from '../types/duration-style.type';

/** Milliseconds in one minute. */
const MINUTE_MS = 60_000;

/**
 * Formats a duration as a clock with minutes uncapped and seconds floored.
 * @param ms Duration in milliseconds.
 * @returns Duration clock such as `00:42` or `61:00`.
 */
const clockDuration = (ms: number): string => {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
};

/**
 * Formats a duration as seconds under a minute and minutes plus seconds above.
 * @param ms Duration in milliseconds.
 * @returns Duration label such as `4.2 s` or `1 min 12 s`.
 */
const shortDuration = (ms: number): string => {
  if (ms < MINUTE_MS) return `${(ms / 1000).toFixed(1)} s`;
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes} min ${seconds} s`;
};

/** Exhaustive duration formatter lookup keyed by style. */
const FORMATTERS = {
  clock: clockDuration,
  short: shortDuration,
} satisfies Record<DurationStyle, (ms: number) => string>;

/**
 * Formats a duration in milliseconds in the requested style.
 * @param ms Duration in milliseconds.
 * @param style How the duration is written: clock or short.
 * @returns Formatted duration label.
 */
export const formatDuration = (ms: number, style: DurationStyle): string => FORMATTERS[style](ms);
