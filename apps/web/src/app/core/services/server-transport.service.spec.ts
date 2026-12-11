import { TestBed } from '@angular/core/testing';
import { encodeBase64Url } from '@contract/signal/base64url.util';
import { PROTOCOL_VERSION } from '@contract/signal/protocol-version.constant';
import { RELAY_KEEPALIVE } from '@contract/signal/relay-keepalive.constant';
import type { RoomCreated } from '@contract/signal/room-created.model';
import { roomIdFromValue } from '@contract/signal/room-id.model';
import { type Sid, sidFromBytes } from '@contract/signal/sid.model';
import * as Result from 'effect/Result';
import { firstValueFrom, of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RoomsApiService } from '../api/rooms-api.service';
import type { RoomsApiError } from '../api/rooms-api-errors.model';
import { RoomsRequestFailed } from '../api/rooms-api-errors.model';
import type { SignalLoss } from '../types/signal-loss.type';
import { ServerTransport } from './server-transport.service';
import { FakeWebSocket } from './web-socket.fake';
import { WEB_SOCKET_CONSTRUCTOR } from './web-socket-constructor.token';

const pakeY = encodeBase64Url(new Uint8Array(32).fill(1));

const roomId = roomIdFromValue(42);
const hostSid = sidFromBytes(new Uint8Array(16).fill(1));
const room: RoomCreated = { roomId, sid: hostSid };

/**
 * Builds a transport whose room API reports one fixed result.
 * @param result Result the API returns.
 * @returns The transport under test.
 */
const transportWith = (result: Result.Result<RoomCreated, RoomsApiError>): ServerTransport => {
  TestBed.configureTestingModule({
    providers: [
      ServerTransport,
      { provide: RoomsApiService, useValue: { createRoom: () => of(result) } },
      { provide: WEB_SOCKET_CONSTRUCTOR, useValue: FakeWebSocket },
    ],
  });
  return TestBed.inject(ServerTransport);
};

/**
 * Waits for the transport to ask the fake for a socket.
 * @returns The socket the transport opened.
 */
const socketAfterConnect = async (): Promise<FakeWebSocket> => {
  await Promise.resolve();
  const socket = FakeWebSocket.instances.at(-1);
  if (!socket) throw new Error('the transport opened no socket');
  return socket;
};

/**
 * Opens a transport as the host, with the socket connected.
 * @returns The transport and its socket.
 */
const hostTransport = async (): Promise<{ transport: ServerTransport; socket: FakeWebSocket }> => {
  const transport = transportWith(Result.succeed(room));
  const created = firstValueFrom(transport.createRoom());
  const socket = await socketAfterConnect();
  socket.open();
  await created;
  return { transport, socket };
};

/**
 * Starts a guest join and takes the socket up to open.
 * @returns The transport, its socket, and the pending join.
 */
const guestTransport = async (): Promise<{
  transport: ServerTransport;
  socket: FakeWebSocket;
  joined: Promise<Sid>;
}> => {
  const transport = transportWith(Result.succeed(room));
  const joined = firstValueFrom(transport.joinRoom(roomId));
  const socket = await socketAfterConnect();
  socket.open();
  await Promise.resolve();
  return { transport, socket, joined };
};

beforeEach(() => {
  FakeWebSocket.reset();
  TestBed.resetTestingModule();
});

/**
 * Collects every loss the transport reports.
 * @param transport Transport to watch.
 * @returns The list the reported losses land in.
 */
const lossesOf = (transport: ServerTransport): SignalLoss[] => {
  const losses: SignalLoss[] = [];
  transport.lost$.subscribe((loss) => losses.push(loss));
  return losses;
};

/**
 * Counts the keepalive frames a socket received.
 * @param socket Socket the transport wrote to.
 * @returns Number of raw ping frames.
 */
const pingsOf = (socket: FakeWebSocket): number =>
  socket.sent.filter((frame) => frame === 'ping').length;

describe('ServerTransport createRoom', () => {
  describe('success', () => {
    it('opens the host socket and resolves once it connects', async () => {
      const transport = transportWith(Result.succeed(room));

      const created = firstValueFrom(transport.createRoom());
      const socket = await socketAfterConnect();
      socket.open();

      await expect(created).resolves.toEqual(room);
      expect(socket.url.endsWith(`/rooms/${room.roomId}/ws?sid=${room.sid}`)).toBe(true);
    });
  });

  describe('invariants', () => {
    it('rejects without opening a socket when the API reports a failure', async () => {
      const transport = transportWith(Result.fail(new RoomsRequestFailed({ cause: 'boom' })));

      await expect(firstValueFrom(transport.createRoom())).rejects.toMatchObject({
        _tag: 'RoomsRequestFailed',
      });
      expect(FakeWebSocket.instances).toHaveLength(0);
    });

    it('rejects when the socket fails before it opens', async () => {
      const transport = transportWith(Result.succeed(room));

      const created = firstValueFrom(transport.createRoom());
      const socket = await socketAfterConnect();
      socket.fail();

      await expect(created).rejects.toThrow('relay socket failed');
    });
  });
});

describe('ServerTransport joinRoom', () => {
  describe('success', () => {
    it('sends join on open and resolves with the host sid', async () => {
      const { socket, joined } = await guestTransport();

      expect(socket.sent).toEqual([JSON.stringify({ type: 'join', protocol: PROTOCOL_VERSION })]);
      expect(socket.url.endsWith(`/rooms/${roomId}/ws`)).toBe(true);

      socket.receive({ type: 'joined', sid: hostSid });

      await expect(joined).resolves.toBe(hostSid);
    });
  });

  describe('invariants', () => {
    it('rejects with the relay error code when the relay refuses the join', async () => {
      const { socket, joined } = await guestTransport();

      socket.receive({ type: 'error', code: 'room-full' });

      await expect(joined).rejects.toThrow('room-full');
    });

    it('rejects when the socket closes before the join is answered', async () => {
      const { socket, joined } = await guestTransport();

      socket.closeFromRelay();

      await expect(joined).rejects.toThrow('relay socket closed');
    });
  });
});

describe('ServerTransport send', () => {
  describe('success', () => {
    it('writes the frame as JSON to the open socket', async () => {
      const { transport, socket } = await hostTransport();

      transport.send({ type: 'pake', y: pakeY });

      expect(socket.sent).toEqual([JSON.stringify({ type: 'pake', y: pakeY })]);
    });
  });

  describe('invariants', () => {
    it('writes nothing after the transport is closed', async () => {
      const { transport, socket } = await hostTransport();

      transport.close();
      transport.send({ type: 'pake', y: pakeY });

      expect(socket.sent).toEqual([]);
    });
  });
});

describe('ServerTransport close', () => {
  describe('invariants', () => {
    it('closes the socket and rejects a pending join', async () => {
      const { transport, socket, joined } = await guestTransport();

      transport.close();

      await expect(joined).rejects.toThrow('Transport closed');
      expect(socket.readyState).toBe(FakeWebSocket.CLOSED);
      expect(socket.sent).toHaveLength(1);
    });
  });
});

describe('ServerTransport messages$', () => {
  describe('success', () => {
    it('emits every parsed inbound frame', async () => {
      const { transport, socket } = await hostTransport();
      const received: unknown[] = [];
      transport.messages$.subscribe((message) => received.push(message));

      socket.receive({ type: 'peer-joined' });
      socket.receive({ type: 'pake', y: pakeY });

      expect(received).toEqual([{ type: 'peer-joined' }, { type: 'pake', y: pakeY }]);
    });
  });

  describe('invariants', () => {
    it('skips frames that do not match the wire contract', async () => {
      const { transport, socket } = await hostTransport();
      const received: unknown[] = [];
      transport.messages$.subscribe((message) => received.push(message));

      socket.receive({ type: 'nope' });

      expect(received).toEqual([]);
    });
  });
});

describe('ServerTransport lost$', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('success', () => {
    it('reports peer-lost when the relay says the peer failed', async () => {
      const { transport, socket } = await hostTransport();
      const losses = lossesOf(transport);

      socket.receive({ type: 'error', code: 'peer-failed' });

      expect(losses).toEqual(['peer-lost']);
    });

    it('reports room-expired when the relay expires the room', async () => {
      const { transport, socket } = await hostTransport();
      const losses = lossesOf(transport);

      socket.receive({ type: 'error', code: 'room-expired' });

      expect(losses).toEqual(['room-expired']);
    });

    it('reports connection-lost when the relay closes a joined socket', async () => {
      const { transport, socket, joined } = await guestTransport();
      socket.receive({ type: 'joined', sid: hostSid });
      await joined;
      const losses = lossesOf(transport);

      socket.closeFromRelay();

      expect(losses).toEqual(['connection-lost']);
    });

    it('reports connection-lost when the relay socket errors', async () => {
      const { transport, socket } = await hostTransport();
      const losses = lossesOf(transport);

      socket.fail();

      expect(losses).toEqual(['connection-lost']);
    });
  });

  describe('invariants', () => {
    it('reports connection-lost when no frame arrives within the stale window', async () => {
      const { transport } = await hostTransport();
      const losses = lossesOf(transport);

      await vi.advanceTimersByTimeAsync(RELAY_KEEPALIVE.staleMs);

      expect(losses).toEqual(['connection-lost']);
    });

    it('keeps the room alive while frames keep arriving', async () => {
      const { transport, socket } = await hostTransport();
      const losses = lossesOf(transport);

      await vi.advanceTimersByTimeAsync(RELAY_KEEPALIVE.staleMs - 1);
      socket.receiveText('pong');
      await vi.advanceTimersByTimeAsync(RELAY_KEEPALIVE.staleMs - 1);

      expect(losses).toEqual([]);
    });

    it('reports one loss per room however many arrive', async () => {
      const { transport, socket } = await hostTransport();
      const losses = lossesOf(transport);

      socket.receive({ type: 'error', code: 'peer-failed' });
      socket.receive({ type: 'error', code: 'room-expired' });
      socket.closeFromRelay();

      expect(losses).toEqual(['peer-lost']);
    });

    it('reports nothing after the transport closes', async () => {
      const { transport, socket } = await hostTransport();
      const losses = lossesOf(transport);

      transport.close();
      socket.receive({ type: 'error', code: 'peer-failed' });
      socket.closeFromRelay();

      expect(losses).toEqual([]);
    });

    it('rejects the join instead of reporting a loss when peer-failed arrives early', async () => {
      const { transport, socket, joined } = await guestTransport();
      const losses = lossesOf(transport);

      socket.receive({ type: 'error', code: 'peer-failed' });

      await expect(joined).rejects.toThrow('peer-failed');
      expect(losses).toEqual([]);
    });
  });

  describe('regressions', () => {
    it('reports nothing after the relay refused the join', async () => {
      const { transport, socket, joined } = await guestTransport();
      const losses = lossesOf(transport);

      socket.receive({ type: 'error', code: 'room-full' });
      await expect(joined).rejects.toThrow('room-full');

      socket.closeFromRelay();

      expect(losses).toEqual([]);
    });

    it('reports a loss in the room entered after a close', async () => {
      const transport = transportWith(Result.succeed(room));
      const losses = lossesOf(transport);
      const first = firstValueFrom(transport.createRoom());
      const firstSocket = await socketAfterConnect();
      firstSocket.open();
      await first;

      firstSocket.receive({ type: 'error', code: 'peer-failed' });
      expect(losses).toEqual(['peer-lost']);

      transport.close();
      const second = firstValueFrom(transport.createRoom());
      const secondSocket = await socketAfterConnect();
      secondSocket.open();
      await second;

      secondSocket.receive({ type: 'error', code: 'peer-failed' });
      firstSocket.receive({ type: 'error', code: 'peer-failed' });

      expect(losses).toEqual(['peer-lost', 'peer-lost']);
    });
  });
});

describe('ServerTransport keepalive', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('success', () => {
    it('pings on entering the room and every ping interval after', async () => {
      const { socket } = await hostTransport();

      await vi.advanceTimersByTimeAsync(1);
      const onEntry = pingsOf(socket);
      await vi.advanceTimersByTimeAsync(RELAY_KEEPALIVE.pingMs);

      expect(onEntry).toBe(1);
      expect(pingsOf(socket)).toBe(2);
    });

    it('pings once a guest join resolves', async () => {
      const { socket, joined } = await guestTransport();

      socket.receive({ type: 'joined', sid: hostSid });
      await joined;
      await vi.advanceTimersByTimeAsync(1);

      expect(pingsOf(socket)).toBe(1);
    });
  });

  describe('invariants', () => {
    it('sends ping as raw text', async () => {
      const { socket } = await hostTransport();

      await vi.advanceTimersByTimeAsync(1);

      expect(socket.sent.at(-1)).toBe('ping');
    });

    it('keeps pong out of the inbound message stream', async () => {
      const { transport, socket } = await hostTransport();
      const received: unknown[] = [];
      transport.messages$.subscribe((message) => received.push(message));

      socket.receiveText('pong');

      expect(received).toEqual([]);
    });

    it('stops pinging after the transport closes', async () => {
      const { transport, socket } = await hostTransport();
      await vi.advanceTimersByTimeAsync(1);

      transport.close();
      await vi.advanceTimersByTimeAsync(RELAY_KEEPALIVE.pingMs * 2);

      expect(pingsOf(socket)).toBe(1);
    });

    it('stops pinging after a loss', async () => {
      const { transport, socket } = await hostTransport();
      const losses = lossesOf(transport);
      await vi.advanceTimersByTimeAsync(1);

      socket.receive({ type: 'error', code: 'peer-failed' });
      await vi.advanceTimersByTimeAsync(RELAY_KEEPALIVE.pingMs * 3);

      expect(losses).toEqual(['peer-lost']);
      expect(pingsOf(socket)).toBe(1);
    });
  });
});
