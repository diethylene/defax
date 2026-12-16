/** Milliseconds in one minute. */
const MINUTE_MS = 60_000;

/**
 * Formats a duration as seconds under a minute and minutes plus seconds above.
 * @param ms Elapsed time in milliseconds.
 * @returns Duration label such as `4.2 s` or `1 min 12 s`.
 */
export const formatDuration = (ms: number): string => {
  if (ms < MINUTE_MS) return `${(ms / 1000).toFixed(1)} s`;
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes} min ${seconds} s`;
};
