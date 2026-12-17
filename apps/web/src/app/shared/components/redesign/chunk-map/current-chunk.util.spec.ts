import { describe, expect, it } from 'vitest';
import { currentChunk } from './current-chunk.util';

describe('currentChunk', () => {
  describe('success', () => {
    it('returns the index of the first cell not acked', () => {
      expect(currentChunk([{ state: 'acked' }, { state: 'acked' }, { state: 'queued' }])).toBe(2);
    });

    it('returns zero when the first cell is not acked', () => {
      expect(currentChunk([{ state: 'in-flight' }, { state: 'queued' }])).toBe(0);
    });
  });

  describe('invariants', () => {
    it('returns undefined when every cell is acked', () => {
      expect(currentChunk([{ state: 'acked' }, { state: 'acked' }])).toBeUndefined();
    });

    it('returns undefined for an empty map', () => {
      expect(currentChunk([])).toBeUndefined();
    });
  });
});
