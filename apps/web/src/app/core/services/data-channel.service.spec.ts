import { CHANNEL_HEARTBEAT } from '@contract/channel/channel-heartbeat.constant';
import { firstValueFrom, type Observable } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RtcChannel } from '../interfaces/rtc-channel.interface';
import type { DataChannelSource } from '../types/data-channel-source.type';
import type { PeerConnectionSource } from '../types/peer-connection-source.type';
import { DataChannelService } from './data-channel.service';

/**
 * Builds one chunk of the given length.
 * @param byteLength Bytes in the chunk.
 * @returns Chunk bytes.
 */
const aChunk = (byteLength: number): ArrayBuffer => new Uint8Array(byteLength).fill(1).buffer;

/** Values a stream emitted, and whether it has completed. */
interface Collected<T> {
  /** Values the stream emitted, in order. */
  readonly values: T[];
  /** Tells whether the stream has completed. */
  readonly isDone: () => boolean;
}

/**
 * Records what a stream emits and whether it completes.
 * @param source Stream to subscribe to.
 * @returns The recorder, filled as the stream emits.
 */
const collect = <T>(source: Observable<T>): Collected<T> => {
  const values: T[] = [];
  const state = { done: false };
  source.subscribe({
    next: (value) => values.push(value),
    complete: () => {
      state.done = true;
    },
  });
  return { values, isDone: () => state.done };
};

/** Data channel double the handle reads and writes, with the peer side exposed. */
class FakeChannel extends EventTarget implements DataChannelSource {
  /** Frame type the handle asked the channel to deliver. */
  binaryType: BinaryType = 'blob';
  /** Bytes waiting to reach the peer. */
  bufferedAmount = 0;
  /** Buffer size whose drop notifies the handle that the peer is taking bytes. */
  bufferedAmountLowThreshold = 0;
  /** Whether the channel can still carry frames. */
  readyState: RTCDataChannelState = 'open';
  /** Frames the handle sent, in order. */
  readonly sent: (string | ArrayBuffer | Blob | ArrayBufferView)[] = [];

  /** Records one outbound frame. */
  send = (data: string | ArrayBuffer | Blob | ArrayBufferView): void => {
    this.sent.push(data);
  };

  /** Closes the channel and reports the close to the handle. */
  close = (): void => {
    this.readyState = 'closed';
    this.dispatchEvent(new Event('close'));
  };

  /** Emits once the peer sends one inbound frame. */
  receive = (data: string | ArrayBuffer): void => {
    this.dispatchEvent(new MessageEvent('message', { data }));
  };
}

/** Peer connection double the handle reads and writes. */
class FakePeer extends EventTarget implements PeerConnectionSource {
  /** State the handle reads when the connection reports a change. */
  connectionState: RTCPeerConnectionState = 'connected';
  /** Tells whether the handle closed the peer. */
  isClosed = false;

  /** Reports no stats, which the route reader turns into a direct route. */
  getStats = (): Promise<RTCStatsReport> => Promise.resolve(new Map<string, unknown>());

  /** Records that the handle closed the peer. */
  close = (): void => {
    this.isClosed = true;
  };

  /** Moves the connection to failed and reports the change. */
  fail = (): void => {
    this.connectionState = 'failed';
    this.dispatchEvent(new Event('connectionstatechange'));
  };
}

/** One handle over fresh fakes. */
interface HandleUnderTest {
  /** Channel the handle drives. */
  readonly channel: FakeChannel;
  /** Peer connection owning the channel. */
  readonly peer: FakePeer;
  /** Handle the transfer would drive. */
  readonly handle: RtcChannel;
}

/**
 * Builds one handle over fresh fakes.
 * @returns The fakes and the handle wrapping them.
 */
const aHandle = (): HandleUnderTest => {
  const channel = new FakeChannel();
  const peer = new FakePeer();
  return { channel, peer, handle: new DataChannelService().wrap(channel, peer) };
};

describe('DataChannelService', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('success', () => {
    it('delivers binary frames to messages$', () => {
      const { channel, handle } = aHandle();
      const messages = collect(handle.messages$);

      channel.receive(aChunk(4));

      expect(messages.values.map((chunk) => chunk.byteLength)).toEqual([4]);
    });

    it('decodes the receiver verdict from control frames', () => {
      const { channel, handle } = aHandle();
      const controls = collect(handle.control$);

      channel.receive(JSON.stringify({ type: 'verify-result', ok: false }));

      expect(controls.values).toEqual([{ type: 'verify-result', ok: false }]);
    });

    it('emits the route the peer stats report', async () => {
      const { handle } = aHandle();

      await expect(firstValueFrom(handle.route$)).resolves.toBe('direct');
    });

    it('sends a heartbeat frame every heartbeat interval', () => {
      const { channel } = aHandle();

      vi.advanceTimersByTime(CHANNEL_HEARTBEAT.pingMs * 2);

      expect(channel.sent).toEqual([
        JSON.stringify({ type: 'ping' }),
        JSON.stringify({ type: 'ping' }),
      ]);
    });
  });

  describe('invariants', () => {
    it('drops heartbeats and undecodable text from control$', () => {
      const { channel, handle } = aHandle();
      const controls = collect(handle.control$);

      channel.receive(JSON.stringify({ type: 'ping' }));
      channel.receive('not a control frame');
      channel.receive(JSON.stringify({ type: 'verify-result', ok: 'yes' }));

      expect(controls.values).toEqual([]);
    });

    it('reports the peer lost once after a silent idle window and completes', () => {
      const { channel, handle } = aHandle();
      const lost = collect(handle.lost$);

      vi.advanceTimersByTime(CHANNEL_HEARTBEAT.idleMs - CHANNEL_HEARTBEAT.pingMs);
      channel.receive(aChunk(1));
      vi.advanceTimersByTime(CHANNEL_HEARTBEAT.idleMs - 1);
      expect(lost.values).toEqual([]);

      vi.advanceTimersByTime(1);

      expect(lost.values).toEqual([undefined]);
      expect(lost.isDone()).toBe(true);

      channel.dispatchEvent(new Event('close'));
      vi.advanceTimersByTime(CHANNEL_HEARTBEAT.idleMs);

      expect(lost.values).toEqual([undefined]);
    });

    it('reports the peer lost when the channel closes underfoot', () => {
      const { channel, handle } = aHandle();
      const lost = collect(handle.lost$);

      channel.close();

      expect(lost.values).toEqual([undefined]);
      expect(lost.isDone()).toBe(true);
    });

    it('reports the peer lost when the connection fails', () => {
      const { peer, handle } = aHandle();
      const lost = collect(handle.lost$);

      peer.fail();

      expect(lost.values).toEqual([undefined]);
      expect(lost.isDone()).toBe(true);
    });

    it('never reports its own close as a loss', () => {
      const { channel, peer, handle } = aHandle();
      const lost = collect(handle.lost$);

      handle.close();
      vi.advanceTimersByTime(CHANNEL_HEARTBEAT.idleMs * 2);

      expect(lost.values).toEqual([]);
      expect(lost.isDone()).toBe(true);
      expect(channel.readyState).toBe('closed');
      expect(peer.isClosed).toBe(true);
    });

    it('stops the heartbeat once the handle closes', () => {
      const { channel, handle } = aHandle();
      vi.advanceTimersByTime(CHANNEL_HEARTBEAT.pingMs);
      const sentAtClose = channel.sent.length;

      handle.close();
      vi.advanceTimersByTime(CHANNEL_HEARTBEAT.pingMs * 3);

      expect(channel.sent.length).toBe(sentAtClose);
    });
  });

  describe('regressions', () => {
    it('replays a chunk the peer sent before the consumer attached', () => {
      const { channel, handle } = aHandle();
      channel.receive(aChunk(8));
      channel.receive(aChunk(2));

      const messages = collect(handle.messages$);

      expect(messages.values.map((chunk) => chunk.byteLength)).toEqual([8, 2]);
    });
  });
});
