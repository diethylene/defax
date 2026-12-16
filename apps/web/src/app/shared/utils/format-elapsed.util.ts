/**
 * Formats an elapsed duration as minutes and seconds, flooring partial seconds.
 * @param elapsedMs Elapsed time in milliseconds.
 * @returns time as mm:ss with minutes uncapped.
 */
export const formatElapsed = (elapsedMs: number): string => {
  const totalSeconds = Math.floor(elapsedMs / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
};
