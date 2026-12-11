import { describe, expect, it } from 'vitest';
import { receiveErrorCopy, selectReceiveErrorCopy } from './receive.selectors';
import type { ReceiveErrorTag, ReceiveStatus } from './receive-transitions';

const failed = (error: ReceiveErrorTag): ReceiveStatus => ({ _tag: 'Failed', error });

describe('selectReceiveErrorCopy', () => {
  describe('success', () => {
    it('returns the copy for the current failure', () => {
      expect(selectReceiveErrorCopy.projector(failed('verification-failed'))).toEqual({
        message: "The file didn't arrive intact",
        detail:
          "Your copy didn't match the sender's, so it can't be trusted. Ask the sender to start over.",
      });
    });

    it('returns the storage failure copy', () => {
      expect(selectReceiveErrorCopy.projector(failed('storage-full'))).toEqual({
        message: 'Not enough storage space',
        detail: 'This device ran out of space for the file. Free up some space, then start over.',
      });
    });
  });

  describe('invariants', () => {
    it('returns undefined while the receive has not failed', () => {
      expect(selectReceiveErrorCopy.projector({ _tag: 'Idle' })).toBeUndefined();
    });

    it('has a message and a detail for every failure tag', () => {
      expect(Object.keys(receiveErrorCopy).sort()).toEqual([
        'handshake-failed',
        'missing-metadata',
        'storage-full',
        'transfer-failed',
        'verification-failed',
      ]);
      expect(
        Object.values(receiveErrorCopy).every((copy) => copy.message !== '' && copy.detail !== ''),
      ).toBe(true);
    });
  });
});
