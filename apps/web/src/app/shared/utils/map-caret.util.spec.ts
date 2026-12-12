import type { InputMask } from '@web/shared/types/input-mask.type';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { mapCaret } from './map-caret.util';

/**
 * Masks text to its digits, dropping everything else.
 * @param raw Text to mask.
 * @returns The digits in `raw`, in order.
 */
const digitsOnly: InputMask = (raw) => raw.replaceAll(/[^0-9]/g, '');

/**
 * Masks text to its digits, with a dash after the third one once a fourth arrives.
 * @param raw Text to mask.
 * @returns The masked text.
 */
const dashAfterThreeDigits: InputMask = (raw) => {
  const digits = digitsOnly(raw);
  return digits.length > 3 ? `${digits.slice(0, 3)}-${digits.slice(3)}` : digits;
};

describe('mapCaret', () => {
  describe('success', () => {
    it('moves the caret past an inserted dash', () => {
      expect(mapCaret(dashAfterThreeDigits, '1234', 4)).toBe(5);
    });

    it('keeps the caret before a dash the mask has not inserted yet', () => {
      expect(mapCaret(dashAfterThreeDigits, '123', 3)).toBe(3);
    });

    it('pulls the caret left over a character the mask drops', () => {
      expect(mapCaret(digitsOnly, '1a2', 3)).toBe(2);
    });

    it('returns zero for a caret at the start', () => {
      expect(mapCaret(digitsOnly, '1a2', 0)).toBe(0);
    });

    it('returns the masked length for a caret at the end', () => {
      expect(mapCaret(digitsOnly, '1a2', 3)).toBe(2);
    });
  });

  describe('invariants', () => {
    it('stays within the masked text', () => {
      fc.assert(
        fc.property(fc.string(), fc.nat(), (raw, seed) => {
          const caret = seed % (raw.length + 1);
          const mapped = mapCaret(dashAfterThreeDigits, raw, caret);
          return mapped >= 0 && mapped <= dashAfterThreeDigits(raw).length;
        }),
        { seed: 42 },
      );
    });
  });

  describe('regressions', () => {
    it('maps by the text before the caret, not the whole text', () => {
      expect(mapCaret(digitsOnly, '1a2b3', 3)).toBe(2);
    });
  });
});
