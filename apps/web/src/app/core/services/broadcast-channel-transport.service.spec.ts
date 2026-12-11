import { TestBed } from '@angular/core/testing';
import { encodeBase64Url } from '@contract/signal/base64url.util';
import { randomRoomId } from '@contract/signal/room-id.model';
import { firstValueFrom, fromEvent, timeout } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SignalMessage } from '../../shared/utils/signal-message.util';
import type { SignalLoss } from '../types/signal-loss.type';
import { BroadcastChannelTransport } from './broadcast-channel-transport.service';

const pakeY = encodeBase64Url(new Uint8Array(32).fill(1));

/** Transports the current test opened. */
const opened: BroadcastChannelTransport[] = [];

/**
 * Builds a transport inside the testing injection context.
 * @returns A fresh transport.
 */
const transport = (): BroadcastChannelTransport => {
  const created = TestBed.runInInjectionContext(() => new BroadcastChannelTransport());
  opened.push(created);
  return created;
};

/**
 * Collects every loss the transport reports.
 * @param transport Transport to watch.
 * @returns The list the reported losses land in.
 */
const lossesOf = (transport: BroadcastChannelTransport): SignalLoss[] => {
  const losses: SignalLoss[] = [];
  transport.lost$.subscribe((loss) => losses.push(loss));
  return losses;
};

beforeEach(() => {
  TestBed.configureTestingModule({});
});

afterEach(() => {
  opened.forEach((created) => {
    created.close();
  });
  opened.length = 0;
  vi.restoreAllMocks();
  TestBed.resetTestingModule();
});

describe('BroadcastChannelTransport room lifecycle', () => {
  it('creates a room with a room id and a base64url sid', async () => {
    const host = transport();
    const room = await firstValueFrom(host.createRoom());
    expect(room.roomId).toMatch(/^[1-9]\d{5}$/);
    expect(room.sid).toMatch(/^[A-Za-z0-9_-]{22}$/);
    host.close();
  });

  it('notifies the host, hands out the sid, and relays messages sent after the join', async () => {
    const host = transport();
    const guest = transport();
    const guestReceived: SignalMessage[] = [];
    guest.messages$.subscribe((message) => guestReceived.push(message));
    const hostReceived: SignalMessage[] = [];
    host.messages$.subscribe((message) => hostReceived.push(message));

    const room = await firstValueFrom(host.createRoom());
    const sid = await firstValueFrom(guest.joinRoom(room.roomId));
    host.send({ type: 'pake', y: pakeY });
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(sid).toEqual(room.sid);
    expect(guestReceived[0]).toEqual({ type: 'joined', sid: room.sid });
    expect(guestReceived[1]).toEqual({ type: 'pake', y: pakeY });
    expect(hostReceived.some((message) => message.type === 'peer-joined')).toBe(true);

    host.close();
    guest.close();
  });

  it('does not hold messages sent before a guest joins', async () => {
    const host = transport();
    const guest = transport();
    const guestReceived: SignalMessage[] = [];
    guest.messages$.subscribe((message) => guestReceived.push(message));

    const room = await firstValueFrom(host.createRoom());
    host.send({ type: 'pake', y: pakeY });

    await firstValueFrom(guest.joinRoom(room.roomId));
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(guestReceived).toEqual([{ type: 'joined', sid: room.sid }]);

    host.close();
    guest.close();
  });
});

describe('BroadcastChannelTransport join rejection', () => {
  it('rejects a second join as room-full', async () => {
    const host = transport();
    const first = transport();
    const second = transport();

    const room = await firstValueFrom(host.createRoom());
    await firstValueFrom(first.joinRoom(room.roomId));
    await expect(firstValueFrom(second.joinRoom(room.roomId))).rejects.toThrow('room-full');

    host.close();
    first.close();
    second.close();
  });

  it('rejects a join that speaks an unknown protocol', async () => {
    const host = transport();
    const room = await firstValueFrom(host.createRoom());

    const rogue = new BroadcastChannel(`room-${room.roomId}`);
    const received: unknown[] = [];
    rogue.addEventListener('message', (event: MessageEvent) => {
      received.push(event.data);
    });

    rogue.postMessage({ type: 'join', protocol: 999 });

    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(received).toEqual([{ type: 'error', code: 'protocol-mismatch' }]);

    rogue.close();
    host.close();
  });

  it('stops delivery after close', async () => {
    const host = transport();
    const guest = transport();

    const room = await firstValueFrom(host.createRoom());
    await firstValueFrom(guest.joinRoom(room.roomId));

    const received: SignalMessage[] = [];
    guest.messages$.subscribe((message) => received.push(message));

    guest.close();
    host.send({ type: 'pake', y: pakeY });
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(received).toHaveLength(0);

    host.close();
  });
});

describe('BroadcastChannelTransport lost$', () => {
  describe('success', () => {
    it('posts peer-failed when the page hides in a room', async () => {
      const postMessage = vi.spyOn(BroadcastChannel.prototype, 'postMessage');
      const host = transport();
      await firstValueFrom(host.createRoom());

      window.dispatchEvent(new Event('pagehide'));

      expect(postMessage).toHaveBeenCalledWith({ type: 'error', code: 'peer-failed' });
    });

    it('reports peer-left when the other tab hides', async () => {
      const host = transport();
      const guest = transport();
      const room = await firstValueFrom(host.createRoom());
      await firstValueFrom(guest.joinRoom(room.roomId));
      const lost = firstValueFrom(guest.lost$.pipe(timeout(500)));

      window.dispatchEvent(new Event('pagehide'));

      await expect(lost).resolves.toBe('peer-lost');
    });
  });

  describe('invariants', () => {
    it('posts nothing when the page hides before a join resolves', async () => {
      const postMessage = vi.spyOn(BroadcastChannel.prototype, 'postMessage');
      const guest = transport();
      const joined = firstValueFrom(guest.joinRoom(randomRoomId())).catch(() => undefined);

      window.dispatchEvent(new Event('pagehide'));

      expect(postMessage).toHaveBeenCalledTimes(1);
      guest.close();
      await joined;
    });

    it('posts nothing when the page hides after close', async () => {
      const postMessage = vi.spyOn(BroadcastChannel.prototype, 'postMessage');
      const host = transport();
      await firstValueFrom(host.createRoom());

      host.close();
      window.dispatchEvent(new Event('pagehide'));

      expect(postMessage).not.toHaveBeenCalled();
    });
  });

  describe('regressions', () => {
    it('reports nothing after the host refused the join', async () => {
      const host = transport();
      const first = transport();
      const second = transport();
      const losses = lossesOf(second);
      const room = await firstValueFrom(host.createRoom());
      await firstValueFrom(first.joinRoom(room.roomId));
      await expect(firstValueFrom(second.joinRoom(room.roomId))).rejects.toThrow('room-full');

      const peer = new BroadcastChannel(`room-${room.roomId}`);
      const handled = firstValueFrom(second.messages$.pipe(timeout(500)));

      peer.postMessage({ type: 'error', code: 'peer-failed' });

      await handled;
      expect(losses).toEqual([]);

      peer.close();
      host.close();
      first.close();
      second.close();
    });

    it('reports a loss in the room entered after a close', async () => {
      const host = transport();
      const losses = lossesOf(host);
      const first = await firstValueFrom(host.createRoom());
      const firstPeer = new BroadcastChannel(`room-${first.roomId}`);
      const firstLoss = firstValueFrom(host.lost$.pipe(timeout(500)));

      firstPeer.postMessage({ type: 'error', code: 'peer-failed' });

      await expect(firstLoss).resolves.toBe('peer-lost');
      host.close();

      const second = await firstValueFrom(host.createRoom());
      const secondPeer = new BroadcastChannel(`room-${second.roomId}`);
      const secondLoss = firstValueFrom(host.lost$.pipe(timeout(500)));

      secondPeer.postMessage({ type: 'error', code: 'peer-failed' });

      await expect(secondLoss).resolves.toBe('peer-lost');

      const witness = new BroadcastChannel(`room-${first.roomId}`);
      const heard = firstValueFrom(fromEvent(firstPeer, 'message'));

      witness.postMessage({ type: 'error', code: 'peer-failed' });
      await heard;

      expect(losses).toEqual(['peer-lost', 'peer-lost']);

      witness.close();
      firstPeer.close();
      secondPeer.close();
    });
  });
});
