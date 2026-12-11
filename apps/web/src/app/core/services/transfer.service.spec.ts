import { Injector } from '@angular/core';
import { CHANNEL_HEARTBEAT } from '@contract/channel/channel-heartbeat.constant';
import type { ControlFrame } from '@contract/channel/control-frame.model';
import type { FileMetadata } from '@contract/signal/file-metadata.model';
import { EMPTY, NEVER, of, Subject } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { environment } from '../../../environments/environment';
import type { RtcChannel } from '../interfaces/rtc-channel.interface';
import type { TransferEvent } from '../types/transfer-event.type';
import { HashService } from './hash.service';
import { SignalingService } from './signaling.service';
import { StorageService } from './storage.service';
import { TransferService } from './transfer.service';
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

/** Channel the transfer service drives, with the peer's side exposed. */
interface ChannelFake {
  /** Channel handed to the service under test. */
  readonly channel: RtcChannel;
  /** Chunks the service sent. */
  readonly sent: ArrayBuffer[];
  /** Control frames the service sent. */
  readonly controls: ControlFrame[];
  /** Inbound chunks the peer delivers. */
  readonly messages: Subject<ArrayBuffer>;
  /** Inbound control frames the peer delivers. */
  readonly frames: Subject<ControlFrame>;
  /** Loss the peer or the network reports. */
  readonly lost: Subject<void>;
  /** Closes the channel from the peer's side and reports the loss. */
  readonly drop: () => void;
  /** Tells whether the service closed the channel. */
  readonly isClosed: () => boolean;
}

/**
 * Builds a channel whose route and inbound streams stay silent.
 * A route that never completes keeps the shared stream connected, so the
 * notifier consumes the synchronous started event before the merge subscribes
 * and nothing replays it. A completing route would reset the share and let
 * the merge see it, hiding the bug.
 * @returns Channel that emits nothing on its own.
 */
const aChannel = (): ChannelFake => {
  const messages = new Subject<ArrayBuffer>();
  const frames = new Subject<ControlFrame>();
  const lost = new Subject<void>();
  const sent: ArrayBuffer[] = [];
  const controls: ControlFrame[] = [];
  const state = { closed: false };
  return {
    sent,
    controls,
    messages,
    frames,
    lost,
    drop: () => {
      state.closed = true;
      lost.next();
      lost.complete();
    },
    isClosed: () => state.closed,
    channel: {
      send: (data) => {
        if (state.closed) return EMPTY;
        sent.push(data);
        return of(undefined);
      },
      messages$: messages,
      drain: () => of(undefined),
      close: () => {
        state.closed = true;
      },
      route$: NEVER,
      sendControl: (frame) => {
        controls.push(frame);
      },
      control$: frames,
      lost$: lost,
    },
  };
};

/**
 * Reports the channel lost the way the real handle does: once, then complete.
 * @param channel Channel that lost its peer.
 */
const lose = (channel: ChannelFake): void => {
  channel.lost.next();
  channel.lost.complete();
};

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

/** Service under test with the fakes it runs on. */
interface TransferHarness {
  /** Transfer service wired to the fakes. */
  readonly transfer: TransferService;
  /** Channel the service opens. */
  readonly channel: ChannelFake;
  /** Store the service uses. */
  readonly storage: StorageFake;
}

/**
 * Builds a real TransferService on fake dependencies.
 * @returns Service, its channel and its store.
 */
const aTransfer = (): TransferHarness => {
  const channel = aChannel();
  const storage = aStorage();
  const transfer = Injector.create({
    providers: [
      {
        provide: SignalingService,
        useValue: { sendSealed: () => of(undefined), sealed$: () => of({}) },
      },
      {
        provide: WebRtcService,
        useValue: {
          openResponder: () => of(channel.channel),
          openInitiator: () => of(channel.channel),
        },
      },
      { provide: StorageService, useValue: storage.service },
      {
        provide: HashService,
        useValue: { hashFile: () => of({ type: 'complete', digest: DIGEST }) },
      },
      { provide: TransferService, useClass: TransferService },
    ],
  }).get(TransferService);
  return { transfer, channel, storage };
};

describe('TransferService', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('success', () => {
    it('completes at the announced size with the channel still open', () => {
      const { transfer, channel } = aTransfer();
      const events: TransferEvent[] = [];
      transfer
        .receive({ metadata: aMetadata(20), digest: DIGEST })
        .subscribe((event) => events.push(event));

      channel.messages.next(aChunk(10));
      channel.messages.next(aChunk(10));

      expect(events).toEqual([
        { type: 'started', total: 20 },
        { type: 'progress', transferred: 10 },
        { type: 'progress', transferred: 20 },
        { type: 'complete' },
        { type: 'verified' },
      ]);
      expect(channel.isClosed()).toBe(false);
    });

    it('sends the verdict as a control frame', () => {
      const { transfer, channel } = aTransfer();
      transfer.receive({ metadata: aMetadata(10), digest: DIGEST }).subscribe(() => undefined);

      channel.messages.next(aChunk(10));

      expect(channel.controls).toEqual([{ type: 'verify-result', ok: true }]);
    });

    it('emits verified when the receiver reports a matching digest', async () => {
      const { transfer, channel } = aTransfer();
      const events: TransferEvent[] = [];
      transfer.send(new File([aChunk(4)], 'report.pdf')).subscribe((event) => events.push(event));

      await vi.advanceTimersByTimeAsync(10);
      channel.frames.next({ type: 'verify-result', ok: true });

      expect(events.at(-1)).toEqual({ type: 'verified' });
      expect(channel.isClosed()).toBe(true);
    });

    it('emits verification-failed when the receiver reports a mismatch', async () => {
      const { transfer, channel } = aTransfer();
      const events: TransferEvent[] = [];
      transfer.send(new File([aChunk(4)], 'report.pdf')).subscribe((event) => events.push(event));

      await vi.advanceTimersByTimeAsync(10);
      channel.frames.next({ type: 'verify-result', ok: false });

      expect(events.at(-1)).toEqual({ type: 'failed', error: 'verification-failed' });
    });
  });

  describe('invariants', () => {
    it('emits peer-lost when the channel is lost mid-transfer', () => {
      const { transfer, channel } = aTransfer();
      const events: TransferEvent[] = [];
      transfer
        .receive({ metadata: aMetadata(20), digest: DIGEST })
        .subscribe((event) => events.push(event));

      channel.messages.next(aChunk(10));
      lose(channel);

      expect(events.at(-1)).toEqual({ type: 'failed', error: 'peer-lost' });
      expect(channel.isClosed()).toBe(true);
    });

    it('emits peer-lost when the channel is lost while awaiting the verdict', async () => {
      const { transfer, channel } = aTransfer();
      const events: TransferEvent[] = [];
      transfer.send(new File([aChunk(4)], 'report.pdf')).subscribe((event) => events.push(event));

      await vi.advanceTimersByTimeAsync(10);
      lose(channel);

      expect(events.at(-1)).toEqual({ type: 'failed', error: 'peer-lost' });
    });

    it('ignores a loss after the verdict', () => {
      const { transfer, channel } = aTransfer();
      const events: TransferEvent[] = [];
      transfer
        .receive({ metadata: aMetadata(10), digest: DIGEST })
        .subscribe((event) => events.push(event));

      channel.messages.next(aChunk(10));
      lose(channel);

      expect(events.at(-1)).toEqual({ type: 'verified' });
    });

    it('closes the channel when it stays idle after the verdict', async () => {
      const { transfer, channel } = aTransfer();
      transfer.receive({ metadata: aMetadata(10), digest: DIGEST }).subscribe(() => undefined);

      channel.messages.next(aChunk(10));
      await vi.advanceTimersByTimeAsync(CHANNEL_HEARTBEAT.idleMs);

      expect(channel.isClosed()).toBe(true);
    });
  });

  describe('regressions', () => {
    it('emits started with the announced total before any route event', () => {
      const { transfer } = aTransfer();
      const events: TransferEvent[] = [];
      const subscription = transfer
        .receive({ metadata: aMetadata(20), digest: DIGEST })
        .subscribe((event) => events.push(event));

      subscription.unsubscribe();

      expect(events).toEqual([{ type: 'started', total: 20 }]);
    });

    it('never reports complete when the channel closes before every byte arrives', () => {
      const { transfer, channel, storage } = aTransfer();
      const events: TransferEvent[] = [];
      transfer
        .receive({ metadata: aMetadata(20), digest: DIGEST })
        .subscribe((event) => events.push(event));

      channel.messages.next(aChunk(10));
      lose(channel);

      expect(events).not.toContainEqual({ type: 'complete' });
      expect(storage.downloaded).toEqual([]);
    });

    it('never reports complete when the channel closes before every byte is sent', async () => {
      const { transfer, channel } = aTransfer();
      const events: TransferEvent[] = [];
      const chunkSize = environment.transfer.chunkSize;
      transfer
        .send(new File([aChunk(chunkSize * 2)], 'report.pdf'))
        .subscribe((event) => events.push(event));

      await vi.advanceTimersByTimeAsync(0);
      channel.drop();
      await vi.advanceTimersByTimeAsync(0);

      expect(events.at(-1)).toEqual({ type: 'failed', error: 'peer-lost' });
      expect(events).not.toContainEqual({ type: 'complete' });
      expect(events).not.toContainEqual({ type: 'verified' });
      expect(events.filter((event) => event.type === 'progress')).toEqual([
        { type: 'progress', transferred: chunkSize },
      ]);
    });
  });
});
