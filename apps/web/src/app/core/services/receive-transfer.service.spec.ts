import { Injector } from '@angular/core';
import { CHANNEL_HEARTBEAT } from '@contract/channel/channel-heartbeat.constant';
import type { FileMetadata } from '@contract/signal/file-metadata.model';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { TransferEvent } from '../types/transfer-event.type';
import { HashService } from './hash.service';
import { ReceiveTransferService } from './receive-transfer.service';
import { FakeRtcChannel } from './rtc-channel.fake';
import { SignalingService } from './signaling.service';
import { StorageService } from './storage.service';
import { WebRtcService } from './webrtc.service';

/** Digest the hash fake reports for every assembled file. */
const DIGEST = 'announced-digest';

/**
 * Builds the metadata the sender announced.
 * @param size Bytes in the announced file.
 * @returns Metadata for the receive under test.
 */
const aMetadata = (size: number): FileMetadata => ({
  name: 'report.pdf',
  size,
  mime: 'application/pdf',
  extension: 'pdf',
  lastModified: 1700000000000,
});

/**
 * Builds one chunk of the given length.
 * @param byteLength Bytes in the chunk.
 * @returns Chunk bytes.
 */
const aChunk = (byteLength: number): ArrayBuffer => new Uint8Array(byteLength).fill(1).buffer;

/** Chunk store that keeps every chunk in memory and records downloads. */
interface StorageFake {
  /** Chunks the service stored. */
  readonly stored: ArrayBuffer[];
  /** File names the service downloaded. */
  readonly downloaded: string[];
  /** Store handed to the service under test. */
  readonly service: Record<string, unknown>;
}

/**
 * Builds a chunk store with room for the file.
 * @returns Store capturing what the service does with it.
 */
const aStorage = (): StorageFake => {
  const stored: ArrayBuffer[] = [];
  const downloaded: string[] = [];
  return {
    stored,
    downloaded,
    service: {
      open: () => of(undefined),
      estimate: () => of<StorageEstimate>({ quota: 1_000_000, usage: 0 }),
      storeChunk: (chunk: ArrayBuffer) => {
        stored.push(chunk);
        return of(undefined);
      },
      assemble: () => of(new Blob()),
      close: () => undefined,
      download: (_blob: Blob, name: string) => {
        downloaded.push(name);
      },
    },
  };
};

/** Receiver under test with the channel and store it runs on. */
interface ReceiveHarness {
  /** Receiver wired to the fakes. */
  readonly transfer: ReceiveTransferService;
  /** Channel the receiver opens. */
  readonly channel: FakeRtcChannel;
  /** Store the receiver uses. */
  readonly storage: StorageFake;
  /** Records each close of the signaling connection. */
  readonly closeSignaling: ReturnType<typeof vi.fn>;
}

/**
 * Builds a real receive service on fake dependencies.
 * @returns Receiver, its channel and its store.
 */
const aReceiver = (): ReceiveHarness => {
  const channel = new FakeRtcChannel();
  const storage = aStorage();
  const closeSignaling = vi.fn();
  const transfer = Injector.create({
    providers: [
      {
        provide: SignalingService,
        useValue: { sendSealed: () => of(undefined), sealed$: () => of({}), close: closeSignaling },
      },
      { provide: WebRtcService, useValue: { openResponder: () => of(channel) } },
      { provide: StorageService, useValue: storage.service },
      {
        provide: HashService,
        useValue: { hashFile: () => of({ type: 'complete', digest: DIGEST }) },
      },
      { provide: ReceiveTransferService, useClass: ReceiveTransferService },
    ],
  }).get(ReceiveTransferService);
  return { transfer, channel, storage, closeSignaling };
};

describe('ReceiveTransferService', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('success', () => {
    it('completes at the announced size with the channel still open', () => {
      const { transfer, channel } = aReceiver();
      const events: TransferEvent[] = [];
      transfer
        .receive({ metadata: aMetadata(20), digest: DIGEST })
        .subscribe((event) => events.push(event));

      channel.messages$.next(aChunk(10));
      channel.messages$.next(aChunk(10));

      expect(events).toEqual([
        { type: 'started', total: 20 },
        { type: 'connected' },
        { type: 'progress', transferred: 10 },
        { type: 'progress', transferred: 20 },
        { type: 'complete' },
        { type: 'verified' },
      ]);
      expect(channel.isClosed()).toBe(false);
    });

    it('sends the verdict as a control frame', () => {
      const { transfer, channel } = aReceiver();
      transfer.receive({ metadata: aMetadata(10), digest: DIGEST }).subscribe(() => undefined);

      channel.messages$.next(aChunk(10));

      expect(channel.controls).toEqual([{ type: 'verify-result', ok: true }]);
    });
  });

  describe('invariants', () => {
    it('closes signaling on the first frame from the sender, not on channel open', () => {
      const { transfer, channel, closeSignaling } = aReceiver();
      transfer.receive({ metadata: aMetadata(20), digest: DIGEST }).subscribe(() => undefined);

      expect(closeSignaling).not.toHaveBeenCalled();

      channel.messages$.next(aChunk(1));

      expect(closeSignaling).toHaveBeenCalledOnce();
    });

    it('emits peer-lost when the channel is lost mid-transfer', () => {
      const { transfer, channel } = aReceiver();
      const events: TransferEvent[] = [];
      transfer
        .receive({ metadata: aMetadata(20), digest: DIGEST })
        .subscribe((event) => events.push(event));

      channel.messages$.next(aChunk(10));
      channel.lose();

      expect(events.at(-1)).toEqual({ type: 'failed', error: 'peer-lost' });
      expect(channel.isClosed()).toBe(true);
    });

    it('ignores a loss after the verdict', () => {
      const { transfer, channel } = aReceiver();
      const events: TransferEvent[] = [];
      transfer
        .receive({ metadata: aMetadata(10), digest: DIGEST })
        .subscribe((event) => events.push(event));

      channel.messages$.next(aChunk(10));
      channel.lose();

      expect(events.at(-1)).toEqual({ type: 'verified' });
    });

    it('closes the channel when it stays idle after the verdict', async () => {
      const { transfer, channel } = aReceiver();
      transfer.receive({ metadata: aMetadata(10), digest: DIGEST }).subscribe(() => undefined);

      channel.messages$.next(aChunk(10));
      await vi.advanceTimersByTimeAsync(CHANNEL_HEARTBEAT.idleMs);

      expect(channel.isClosed()).toBe(true);
    });
  });

  describe('regressions', () => {
    it('emits started with the announced total before any route event', () => {
      const { transfer } = aReceiver();
      const events: TransferEvent[] = [];
      const subscription = transfer
        .receive({ metadata: aMetadata(20), digest: DIGEST })
        .subscribe((event) => events.push(event));

      subscription.unsubscribe();

      expect(events).toEqual([{ type: 'started', total: 20 }, { type: 'connected' }]);
    });

    it('never reports complete when the channel closes before every byte arrives', () => {
      const { transfer, channel, storage } = aReceiver();
      const events: TransferEvent[] = [];
      transfer
        .receive({ metadata: aMetadata(20), digest: DIGEST })
        .subscribe((event) => events.push(event));

      channel.messages$.next(aChunk(10));
      channel.lose();

      expect(events).not.toContainEqual({ type: 'complete' });
      expect(storage.downloaded).toEqual([]);
    });
  });
});
