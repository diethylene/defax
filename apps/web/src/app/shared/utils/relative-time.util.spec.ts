import { describe, expect, it } from 'vitest';
import { relativeTime } from './relative-time.util';

/** Fixed "now" the tests measure from, in milliseconds since the epoch. */
const NOW = 1_700_000_000_000;

/**
 * Describes how long ago a span of milliseconds was, relative to the fixed now.
 * @param elapsedMs Span in milliseconds before the fixed now.
 * @return "just now" under a minute, else "N unit(s) ago".
 */
const ago = (elapsedMs: number): string => relativeTime(NOW, NOW - elapsedMs);

describe('relativeTime', () => {
  describe('success', () => {
    it('returns "just now" under a minute', () => {
      expect(ago(0)).toBe('just now');
      expect(ago(59_999)).toBe('just now');
    });

    it('returns singular and plural minutes', () => {
      expect(ago(60_000)).toBe('1 minute ago');
      expect(ago(120_000)).toBe('2 minutes ago');
    });

    it('returns singular and plural hours', () => {
      expect(ago(3_600_000)).toBe('1 hour ago');
      expect(ago(7_200_000)).toBe('2 hours ago');
    });

    it('returns singular and plural days', () => {
      expect(ago(86_400_000)).toBe('1 day ago');
      expect(ago(172_800_000)).toBe('2 days ago');
    });
  });

  describe('invariants', () => {
    it('clamps a future timestamp to "just now"', () => {
      expect(relativeTime(NOW, NOW + 60_000)).toBe('just now');
    });

    it('floors to whole units', () => {
      expect(ago(90_000)).toBe('1 minute ago');
      expect(ago(5_400_000)).toBe('1 hour ago');
      expect(ago(129_600_000)).toBe('1 day ago');
    });
  });
});
