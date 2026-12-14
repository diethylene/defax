import { decodeRoomId } from '@contract/signal/room-id.model';
import { PGP_WORDS } from '@web/shared/constants/pgp-wordlist';
import * as Option from 'effect/Option';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { formatReceiveCode } from './format-receive-code.util';
import { parseReceiveCode, type ReceiveCode } from './passcode.util';

/** Word list entries as the parser returns them, lowercased. */
const WORDS = PGP_WORDS.map((word) => word.toLowerCase());

/** Room codes the parser accepts. */
const roomIdArb = fc
  .integer({ min: 100_000, max: 999_999 })
  .map((value) => Option.getOrThrow(decodeRoomId(String(value))));

/** Two-word passwords the parser accepts. */
const passwordArb = fc
  .tuple(fc.constantFrom(...WORDS), fc.constantFrom(...WORDS))
  .map(([first, second]) => `${first}-${second}`);

/** Receive codes the parser can produce. */
const receiveCodeArb: fc.Arbitrary<ReceiveCode> = fc
  .tuple(roomIdArb, passwordArb)
  .map(([roomId, password]) => ({ roomId, password }));

describe('formatReceiveCode', () => {
  describe('invariants', () => {
    it('round-trips through parseReceiveCode', () => {
      fc.assert(
        fc.property(receiveCodeArb, (code) => {
          expect(parseReceiveCode(formatReceiveCode(code))).toEqual(Option.some(code));
        }),
        { seed: 42 },
      );
    });
  });
});
