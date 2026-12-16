import { describe, expect, it } from 'vitest';
import { formatElapsed } from './format-elapsed.util';

describe('formatElapsed', () => {
  describe('success', () => {
    it('formats zero milliseconds as 00:00', () => {
      expect(formatElapsed(0)).toBe('00:00');
    });

    it('formats forty-two seconds as 00:42', () => {
      expect(formatElapsed(42_000)).toBe('00:42');
    });

    it('keeps minutes uncapped past an hour', () => {
      expect(formatElapsed(3_660_000)).toBe('61:00');
    });
  });

  describe('invariants', () => {
    it('floors partial seconds', () => {
      expect(formatElapsed(42_999)).toBe('00:42');
    });
  });
});
