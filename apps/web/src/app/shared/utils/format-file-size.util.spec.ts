import { describe, expect, it } from 'vitest';
import { formatFileSize } from './format-file-size.util';

describe('formatFileSize', () => {
  describe('success', () => {
    it('formats zero bytes as 0 B', () => {
      expect(formatFileSize(0)).toBe('0 B');
    });

    it('formats sizes under 1 KB in bytes', () => {
      expect(formatFileSize(512)).toBe('512 B');
    });

    it('formats a unit value under 10 with one decimal', () => {
      expect(formatFileSize(1536)).toBe('1.5 KB');
    });

    it('formats a unit value of 10 or more without decimals', () => {
      expect(formatFileSize(10 * 1024)).toBe('10 KB');
    });
  });
});
