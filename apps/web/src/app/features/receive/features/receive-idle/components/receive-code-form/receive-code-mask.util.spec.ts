import { PGP_WORDS } from '@web/shared/constants/pgp-wordlist';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { maskReceiveCode } from './receive-code-mask.util';

const shape = /^\d{0,6}(-[A-Za-z]*(-[A-Za-z]*)?)?$/;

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

    it('starts the second word only after a known PGP word', () => {
      expect(maskReceiveCode('123456appleorca')).toBe('123456-apple-orca');
      expect(maskReceiveCode('123456AppleOrca')).toBe('123456-Apple-Orca');
      expect(maskReceiveCode('123456zzza')).toBe('123456-zzza');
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
        fc.property(fc.string(), (raw) => {
          const masked = maskReceiveCode(raw);
          expect(maskReceiveCode(masked)).toBe(masked);
        }),
      ));

    it('is prefix-stable', () =>
      fc.assert(
        fc.property(fc.string(), fc.nat(20), (raw, offset) => {
          const cut = Math.min(offset, raw.length);
          expect(maskReceiveCode(raw).startsWith(maskReceiveCode(raw.slice(0, cut)))).toBe(true);
        }),
      ));

    it('always matches the shape', () =>
      fc.assert(
        fc.property(fc.string(), (raw) => {
          expect(maskReceiveCode(raw)).toMatch(shape);
        }),
      ));

    it('leaves a valid full code unchanged', () =>
      fc.assert(
        fc.property(
          fc.stringMatching(/^\d{6}$/),
          fc.constantFrom(...PGP_WORDS),
          fc.constantFrom(...PGP_WORDS),
          (digits, first, second) => {
            expect(maskReceiveCode(`${digits}-${first}-${second}`)).toBe(
              `${digits}-${first}-${second}`,
            );
          },
        ),
      ));
  });
});
