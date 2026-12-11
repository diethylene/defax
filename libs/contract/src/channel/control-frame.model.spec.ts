import * as Result from 'effect/Result';
import * as Schema from 'effect/Schema';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { ControlFrame } from './control-frame.model';

const decode = Schema.decodeUnknownResult(ControlFrame);

describe('ControlFrame', () => {
  describe('success', () => {
    it('decodes a ping frame', () => {
      expect(decode({ type: 'ping' })).toEqual(Result.succeed({ type: 'ping' }));
    });

    it('decodes both verify-result verdicts', () => {
      expect(decode({ type: 'verify-result', ok: true })).toEqual(
        Result.succeed({ type: 'verify-result', ok: true }),
      );
      expect(decode({ type: 'verify-result', ok: false })).toEqual(
        Result.succeed({ type: 'verify-result', ok: false }),
      );
    });
  });

  describe('invariants', () => {
    it('rejects a frame type that is not in the contract', () => {
      fc.assert(
        fc.property(
          fc.string().filter((type) => type !== 'ping' && type !== 'verify-result'),
          (type) => {
            expect(Result.isFailure(decode({ type }))).toBe(true);
          },
        ),
        { seed: 42 },
      );
    });

    it('rejects a non-boolean ok', () => {
      fc.assert(
        fc.property(fc.constantFrom(null, 0, 1, 'true', 'false'), (ok) => {
          expect(Result.isFailure(decode({ type: 'verify-result', ok }))).toBe(true);
        }),
        { seed: 42 },
      );
    });

    it('rejects a verify-result without a verdict', () => {
      expect(Result.isFailure(decode({ type: 'verify-result' }))).toBe(true);
    });
  });
});
