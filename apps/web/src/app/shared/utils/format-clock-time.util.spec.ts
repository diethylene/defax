import { describe, expect, it } from 'vitest';
import { formatClockTime } from './format-clock-time.util';

describe('formatClockTime', () => {
  describe('success', () => {
    it('formats local hours, minutes, seconds, and milliseconds', () => {
      const at = new Date(2026, 0, 1, 12, 10, 51, 310).getTime();

      expect(formatClockTime(at)).toBe('12:10:51.310');
    });

    it('zero-pads single-digit hours, minutes, seconds, and milliseconds', () => {
      const at = new Date(2026, 0, 1, 12, 4, 5, 7).getTime();

      expect(formatClockTime(at)).toBe('12:04:05.007');
    });
  });

  describe('regressions', () => {
    it('keeps the hour, so 22:38 never reads as 38:38', () => {
      const morning = new Date(2026, 0, 1, 10, 51, 30, 310).getTime();
      const evening = new Date(2026, 0, 1, 22, 51, 30, 310).getTime();

      expect(formatClockTime(morning)).toBe('10:51:30.310');
      expect(formatClockTime(evening)).toBe('22:51:30.310');
    });
  });
});
