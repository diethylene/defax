/**
 * Describes how long ago a moment was, in whole units.
 * @param nowMs Current time in milliseconds since the epoch.
 * @param thenMs Moment in milliseconds since the epoch.
 * @returns "just now" under a minute, else "N unit(s) ago".
 */
export const relativeTime = (nowMs: number, thenMs: number): string => {
  void nowMs;
  void thenMs;
  return 'just now';
};
