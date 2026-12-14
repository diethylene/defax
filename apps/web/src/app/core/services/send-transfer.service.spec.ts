import { Injector } from '@angular/core';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { environment } from '../../../environments/environment';
import type { TransferEvent } from '../types/transfer-event.type';
import { FakeRtcChannel } from './rtc-channel.fake';
import { SendTransferService } from './send-transfer.service';
import { SignalingService } from './signaling.service';
import { WebRtcService } from './webrtc.service';

/**
 * Builds one chunk of the given length.
 * @param byteLength Bytes in the chunk.
 * @returns Chunk bytes.
 */
const aChunk = (byteLength: number): ArrayBuffer => new Uint8Array(byteLength).fill(1).buffer;

/** Sender under test with the channel it opens. */
interface SendHarness {
  /** Sender wired to the fakes. */
  readonly transfer: SendTransferService;
  /** Channel the sender opens. */
  readonly channel: FakeRtcChannel;
  /** Records each close of the signaling connection. */
  readonly closeSignaling: ReturnType<typeof vi.fn>;
}

/**
 * Builds a real send service on fake dependencies.
 * @returns Sender and its channel.
 */
const aSender = (): SendHarness => {
  const channel = new FakeRtcChannel();
  const closeSignaling = vi.fn();
  const transfer = Injector.create({
    providers: [
      {
        provide: SignalingService,
        useValue: { sendSealed: () => of(undefined), sealed$: () => of({}), close: closeSignaling },
      },
      { provide: WebRtcService, useValue: { openInitiator: () => of(channel) } },
      { provide: SendTransferService, useClass: SendTransferService },
    ],
  }).get(SendTransferService);
  return { transfer, channel, closeSignaling };
};

describe('SendTransferService', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('success', () => {
    it('emits verified when the receiver reports a matching digest', async () => {
      const { transfer, channel } = aSender();
      const events: TransferEvent[] = [];
      transfer.send(new File([aChunk(4)], 'report.pdf')).subscribe((event) => events.push(event));

      await vi.advanceTimersByTimeAsync(10);
      channel.control$.next({ type: 'verify-result', ok: true });

      expect(events.at(-1)).toEqual({ type: 'verified' });
      expect(channel.isClosed()).toBe(true);
    });

    it('emits verification-failed when the receiver reports a mismatch', async () => {
      const { transfer, channel } = aSender();
      const events: TransferEvent[] = [];
      transfer.send(new File([aChunk(4)], 'report.pdf')).subscribe((event) => events.push(event));

      await vi.advanceTimersByTimeAsync(10);
      channel.control$.next({ type: 'verify-result', ok: false });

      expect(events.at(-1)).toEqual({ type: 'failed', error: 'verification-failed' });
    });
  });

  describe('invariants', () => {
    it('closes signaling on the first frame from the receiver, not on channel open', async () => {
      const { transfer, channel, closeSignaling } = aSender();
      transfer.send(new File([aChunk(4)], 'report.pdf')).subscribe(() => undefined);

      await vi.advanceTimersByTimeAsync(10);
      expect(closeSignaling).not.toHaveBeenCalled();

      channel.control$.next({ type: 'ping' });

      expect(closeSignaling).toHaveBeenCalledOnce();
    });

    it('emits peer-lost when the channel is lost while awaiting the verdict', async () => {
      const { transfer, channel } = aSender();
      const events: TransferEvent[] = [];
      transfer.send(new File([aChunk(4)], 'report.pdf')).subscribe((event) => events.push(event));

      await vi.advanceTimersByTimeAsync(10);
      channel.lose();

      expect(events.at(-1)).toEqual({ type: 'failed', error: 'peer-lost' });
    });
  });

  describe('regressions', () => {
    it('never reports complete when the channel closes before every byte is sent', async () => {
      const { transfer, channel } = aSender();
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
