import type { FileMetadata } from '@contract/signal/file-metadata.model';
import { describe, expect, it } from 'vitest';
import { environment } from '../../../environments/environment';
import {
  receiveErrorCopy,
  selectReceiveChunkMap,
  selectReceiveErrorCopy,
  selectReceiveProgress,
} from './receive.selectors';
import { failed, type ReceiveStatus } from './receive-transitions';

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
        'connection-lost',
        'handshake-failed',
        'missing-metadata',
        'peer-lost',
        'room-expired',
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

describe('selectReceiveChunkMap', () => {
  describe('success', () => {
    it('has cells for the announced size before the first sample', () => {
      const file: FileMetadata = {
        name: 'report.pdf',
        size: environment.transfer.chunkSize * 3 + 1,
        mime: 'application/pdf',
        extension: 'pdf',
        lastModified: 1_700_000_000_000,
      };
      const status: ReceiveStatus = {
        _tag: 'Transferring',
        channel: 'open',
        file,
        peerIdentity: {
          browser: 'Firefox 121',
          os: 'Windows',
          timeZone: 'Europe/London',
          language: 'en-GB',
        },
        digest: 'abc',
        progress: { received: 0, total: 0, route: 'direct' },
      };
      const progress = selectReceiveProgress.projector(status, { _tag: 'Idle' });

      const chunks = selectReceiveChunkMap.projector(status, progress, [], undefined);

      expect(chunks.totalChunks).toBe(4);
      expect(chunks.cells).toHaveLength(4);
      expect(chunks.cells.every((cell) => cell.state === 'queued')).toBe(true);
    });
  });
});
