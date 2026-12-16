/**
 * Formats an epoch reading as local hours, minutes, seconds, and milliseconds.
 * @param at Clock reading in epoch milliseconds.
 * @returns Local 24-hour time as `HH:mm:ss.SSS`.
 */
export const formatClockTime = (at: number): string => {
  const date = new Date(at);
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');
  const milliseconds = String(date.getMilliseconds()).padStart(3, '0');
  return `${hours}:${minutes}:${seconds}.${milliseconds}`;
};
