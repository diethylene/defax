import { PGP_WORDS } from '@web/shared/constants/pgp-wordlist';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { maskReceiveCode } from './receive-code-mask.util';

const shape = /^\d{0,6}(-[A-Za-z]*(-[A-Za-z]*)?)?$/;

/** Longest generated code text, in characters. */
const MAX_LENGTH = 40;

/** Casings a user may type a word in. */
const WORD_CASINGS = [
  (word: string) => word.toLowerCase(),
  (word: string) => word.toUpperCase(),
  (word: string) => `${word.slice(0, 1).toUpperCase()}${word.slice(1)}`,
] as const;

/** A PGP word list entry in one of the casings a user may type it. */
const pgpWord = fc
  .tuple(fc.constantFrom(...PGP_WORDS), fc.constantFrom(...WORD_CASINGS))
  .map(([word, casing]) => casing(word));

/** One run of text a user may type or paste into the code input. */
const fragment = fc.oneof(
  { arbitrary: fc.stringMatching(/^\d{1,6}$/), weight: 3 },
  { arbitrary: fc.constantFrom(' ', '-', '_'), weight: 1 },
  { arbitrary: pgpWord, weight: 2 },
  { arbitrary: fc.stringMatching(/^[A-Za-z]{1,8}$/), weight: 2 },
);

/** Text a user may type or paste into the code input: fragments joined up to the length cap. */
const codeText = fc
  .array(fragment, { maxLength: 10 })
  .map((fragments) => fragments.join('').slice(0, MAX_LENGTH));

describe('maskReceiveCode', () => {
  describe('success', () => {
    it('masks each keystroke of a typed code', () => {
      expect(maskReceiveCode('1')).toBe('1');
      expect(maskReceiveCode('123456')).toBe('123456');
      expect(maskReceiveCode('123456a')).toBe('123456-a');
      expect(maskReceiveCode('123456-apple')).toBe('123456-apple');
      expect(maskReceiveCode('123456-apple-o')).toBe('123456-apple-o');
      expect(maskReceiveCode('123456-apple-orca')).toBe('123456-apple-orca');
    });

    it('pastes a code typed with spaces and keeps its letter case', () => {
      expect(maskReceiveCode('123456 Apple Orca')).toBe('123456-Apple-Orca');
    });

    it('collapses repeated separators and drops a leading separator', () => {
      expect(maskReceiveCode('  123456__apple  --orca')).toBe('123456-apple-orca');
    });

    it('keeps letters in the first word until a separator', () => {
      expect(maskReceiveCode('123456appleorca')).toBe('123456-appleorca');
      expect(maskReceiveCode('123456AppleOrca')).toBe('123456-AppleOrca');
    });

    it('keeps the words when a digit is deleted from the digit group', () => {
      expect(maskReceiveCode('12345-apple-orca')).toBe('12345-apple-orca');
    });

    it('drops letters before the digit group and digits after it', () => {
      expect(maskReceiveCode('abc123456')).toBe('123456');
      expect(maskReceiveCode('123456-apple-orca9')).toBe('123456-apple-orca');
    });

    it('shows a trailing dash for a separator at a word boundary', () => {
      expect(maskReceiveCode('123456 ')).toBe('123456-');
      expect(maskReceiveCode('123456-apple ')).toBe('123456-apple-');
      expect(maskReceiveCode('123456-apple-orca ')).toBe('123456-apple-orca');
    });
  });

  describe('invariants', () => {
    it('is idempotent', () =>
      fc.assert(
        fc.property(codeText, (raw) => {
          const masked = maskReceiveCode(raw);
          expect(maskReceiveCode(masked)).toBe(masked);
        }),
        { seed: 42 },
      ));

    it('is prefix-stable', () =>
      fc.assert(
        fc.property(codeText, fc.nat(MAX_LENGTH), (raw, offset) => {
          const cut = Math.min(offset, raw.length);
          expect(maskReceiveCode(raw).startsWith(maskReceiveCode(raw.slice(0, cut)))).toBe(true);
        }),
        { seed: 42 },
      ));

    it('always matches the shape', () =>
      fc.assert(
        fc.property(codeText, (raw) => {
          expect(maskReceiveCode(raw)).toMatch(shape);
        }),
        { seed: 42 },
      ));

    it('leaves a valid full code unchanged', () =>
      fc.assert(
        fc.property(fc.stringMatching(/^\d{6}$/), pgpWord, pgpWord, (digits, first, second) => {
          expect(maskReceiveCode(`${digits}-${first}-${second}`)).toBe(
            `${digits}-${first}-${second}`,
          );
        }),
        { seed: 42 },
      ));
  });

  describe('regressions', () => {
    it('keeps a word whole when it starts with a PGP word', () => {
      expect(maskReceiveCode('123456orcas')).toBe('123456-orcas');
    });
  });
});
