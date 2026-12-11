import { afterEach, describe, expect, it } from 'vitest';
import { readAppliedMode } from './theme-preference.util';

describe('readAppliedMode', () => {
  afterEach(() => {
    document.documentElement.classList.remove('dark');
  });

  describe('success', () => {
    it('returns dark when the root carries the dark class', () => {
      document.documentElement.classList.add('dark');

      expect(readAppliedMode()).toBe('dark');
    });

    it('returns light when the root carries no dark class', () => {
      expect(readAppliedMode()).toBe('light');
    });
  });
});
