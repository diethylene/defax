import { describe, expect, it } from 'vitest';
import { formatDuration } from './format-duration.util';

describe('formatDuration', () => {
  describe('success', () => {
    it('formats zero milliseconds as 00:00 in the clock style', () => {
      expect(formatDuration(0, 'clock')).toBe('00:00');
    });

    it('formats forty-two seconds as 00:42 in the clock style', () => {
      expect(formatDuration(42_000, 'clock')).toBe('00:42');
    });

    it('keeps clock minutes uncapped past an hour', () => {
      expect(formatDuration(3_660_000, 'clock')).toBe('61:00');
    });

    it('formats a short duration under a minute with one decimal second', () => {
      expect(formatDuration(4_200, 'short')).toBe('4.2 s');
    });

    it('formats a short duration above a minute as minutes and seconds', () => {
      expect(formatDuration(72_000, 'short')).toBe('1 min 12 s');
    });
  });

  describe('invariants', () => {
    it('floors partial clock seconds', () => {
      expect(formatDuration(42_999, 'clock')).toBe('00:42');
    });

    it('floors partial short seconds above a minute', () => {
      expect(formatDuration(60_999, 'short')).toBe('1 min 0 s');
    });
  });
});
