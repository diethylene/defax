import type { FileMetadata } from '@contract/signal/file-metadata.model';
import type { Identity } from '@contract/signal/identity.model';
import { roomIdFromValue } from '@contract/signal/room-id.model';
import { describe, expect, it } from 'vitest';
import { selectSendErrorCopy, sendErrorCopy, transferProgressOf } from './send.selectors';
import type { SendErrorTag, SendStatus } from './send-transitions';

const failed = (error: SendErrorTag): SendStatus => ({
  _tag: 'Failed',
  error,
});

const metadata: FileMetadata = {
  name: 'report.pdf',
  size: 3,
  mime: 'application/pdf',
  extension: 'pdf',
  lastModified: 1_700_000_000_000,
};

const peerIdentity: Identity = {
  browser: 'Firefox 121',
  os: 'Windows',
  timeZone: 'Europe/London',
  language: 'en-GB',
};

const transferring: SendStatus = {
  _tag: 'Transferring',
  channel: 'open',
  file: new File(['abc'], 'report.pdf', { type: 'application/pdf' }),
  metadata,
  roomId: roomIdFromValue(0),
  password: 'pw',
  sas: '123456',
  peerIdentity,
  hash: { _tag: 'Complete', digest: 'abc' },
  sent: 2,
  total: 3,
  route: 'relay',
};

describe('selectSendErrorCopy', () => {
  describe('success', () => {
    it('returns the copy for the current failure', () => {
      expect(selectSendErrorCopy.projector(failed('verification-failed'))).toEqual({
        message: "The file didn't arrive intact",
        detail:
          "The receiver's copy didn't match yours, so it can't be trusted. Start over to send it again.",
      });
    });

    it('returns the room failure copy', () => {
      expect(selectSendErrorCopy.projector(failed('room-failed'))).toEqual({
        message: "Couldn't create a transfer code",
        detail:
          "The connection service didn't respond. Check your internet connection, then start over.",
      });
    });
  });

  describe('invariants', () => {
    it('returns undefined while the send has not failed', () => {
      expect(selectSendErrorCopy.projector({ _tag: 'Idle' })).toBeUndefined();
    });

    it('has a message and a detail for every failure tag', () => {
      expect(Object.keys(sendErrorCopy).sort()).toEqual([
        'connection-lost',
        'handshake-failed',
        'hash-failed',
        'peer-lost',
        'room-expired',
        'room-failed',
        'transfer-failed',
        'verification-failed',
      ]);
      expect(
        Object.values(sendErrorCopy).every((copy) => copy.message !== '' && copy.detail !== ''),
      ).toBe(true);
    });
  });
});

describe('transferProgressOf', () => {
  describe('success', () => {
    it('returns the bytes moved and the negotiated route', () => {
      expect(transferProgressOf(transferring)).toEqual({ sent: 2, total: 3, route: 'relay' });
    });
  });

  describe('invariants', () => {
    it('returns undefined before the transfer starts', () => {
      expect(transferProgressOf({ _tag: 'Idle' })).toBeUndefined();
    });
  });
});
