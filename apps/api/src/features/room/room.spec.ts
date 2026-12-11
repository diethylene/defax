import { ProblemDetails } from '@contract/http/problem-details.model';
import { PROTOCOL_VERSION } from '@contract/signal/protocol-version.constant';
import { RELAY_KEEPALIVE } from '@contract/signal/relay-keepalive.constant';
import * as Schema from 'effect/Schema';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Room } from './room';
import { sidFixture, yFixture } from './room.factory';
import {
  FakeState,
  type FakeWebSocket,
  installWebSocketPair,
  installWebSocketRequestResponsePair,
  patchResponse,
} from './room.harness';

/**
 * Builds a room over in-memory state.
 * @param env Bindings the room reads its config from.
 * @returns The fake state and the room under test.
 */
const setup = (env: unknown = {}) => {
  const state = new FakeState();
  const room = new Room(state as unknown as DurableObjectState, env);
  return { state, room };
};

/**
 * Returns one accepted socket, failing loudly when the room accepted none.
 * @param state Fake state holding the sockets.
 * @param tag Tag to look up.
 * @returns The accepted socket.
 */
const socketFor = (state: FakeState, tag: string): FakeWebSocket => {
  const socket = state.getWebSockets(tag)[0];
  if (socket === undefined) throw new Error(`no ${tag} socket`);
  return socket;
};

/** URL the room initializes through. */
const initUrl = 'http://x/rooms/r1/init';
/** URL peers upgrade through. */
const wsUrl = 'http://x/rooms/r1/ws';
/** Fixed clock the keepalive tests run on. */
const START = new Date('2026-01-01T00:00:00.000Z');

/**
 * Initializes the room with a session id.
 * @param room Room under test.
 * @param sid Session id to store.
 * @returns The init response.
 */
const init = (room: Room, sid: string): Promise<Response> =>
  room.fetch(new Request(initUrl, { method: 'POST', body: sid }));

/**
 * Reads a handshake failure as problem+json.
 * @param response Failure response.
 * @returns The decoded problem details.
 */
const problemOf = async (response: Response) =>
  Schema.decodeUnknownSync(ProblemDetails)(await response.json());

/**
 * Initializes the room and admits both roles.
 * @param room Room under test.
 * @param state Fake state holding the sockets.
 * @param sid Session id to store.
 * @returns The initiator and responder sockets.
 */
const connectBoth = async (room: Room, state: FakeState, sid: string) => {
  await init(room, sid);
  await room.fetch(new Request(`${wsUrl}?sid=${sid}`));
  await room.fetch(new Request(wsUrl));
  return {
    initiator: socketFor(state, 'initiator'),
    responder: socketFor(state, 'responder'),
  };
};

describe('Room', () => {
  beforeEach(() => {
    installWebSocketPair();
    installWebSocketRequestResponsePair();
    patchResponse();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('success', () => {
    it('relays a full handshake and erases on disconnect', async () => {
      const { state, room } = setup();
      const sid = sidFixture();
      const y = yFixture();

      expect((await init(room, sid)).status).toBe(204);

      const initiatorUpgrade = await room.fetch(new Request(`${wsUrl}?sid=${sid}`));
      expect(initiatorUpgrade.status).toBe(101);
      const initiator = socketFor(state, 'initiator');

      const responderUpgrade = await room.fetch(new Request(wsUrl));
      expect(responderUpgrade.status).toBe(101);
      const responder = socketFor(state, 'responder');

      await room.webSocketMessage(
        responder as unknown as WebSocket,
        JSON.stringify({ type: 'join', protocol: PROTOCOL_VERSION }),
      );
      expect(initiator.sent).toEqual([JSON.stringify({ type: 'peer-joined' })]);
      expect(responder.sent).toEqual([JSON.stringify({ type: 'joined', sid })]);

      await room.webSocketMessage(
        initiator as unknown as WebSocket,
        JSON.stringify({ type: 'pake', y }),
      );
      expect(responder.sent).toContain(JSON.stringify({ type: 'pake', y }));

      await room.webSocketMessage(
        responder as unknown as WebSocket,
        JSON.stringify({ type: 'pake', y }),
      );
      expect(initiator.sent).toContain(JSON.stringify({ type: 'pake', y }));

      await room.webSocketMessage(
        initiator as unknown as WebSocket,
        JSON.stringify({ type: 'sealed', kind: 'rtc-offer', ct: 'cipher' }),
      );
      expect(responder.sent).toContain(
        JSON.stringify({ type: 'sealed', kind: 'rtc-offer', ct: 'cipher' }),
      );

      await room.webSocketClose(initiator as unknown as WebSocket);
      expect(responder.sent).toContain(JSON.stringify({ type: 'error', code: 'peer-failed' }));
      expect(responder.closed).toBe(true);
      expect(state.storage.deletedAll).toBe(true);
      expect(state.storage.alarm).toBeNull();
    });

    it('arms the expiry alarm on init', async () => {
      const { state, room } = setup({ ROOM_TTL_MS: '60000' });

      await init(room, sidFixture());
      expect(state.storage.alarm).not.toBeNull();
      expect(state.storage.alarm ?? 0).toBeGreaterThan(Date.now());
    });

    it('sets the ping/pong auto-response on construction', () => {
      const { state } = setup();

      expect(state.autoResponse?.request).toBe('ping');
      expect(state.autoResponse?.response).toBe('pong');
    });
  });

  describe('invariants', () => {
    it('rejects a third connection', async () => {
      const { state, room } = setup();
      const sid = sidFixture();

      await init(room, sid);
      await room.fetch(new Request(`${wsUrl}?sid=${sid}`));
      expect((await room.fetch(new Request(wsUrl))).status).toBe(101);
      expect(state.getWebSockets()).toHaveLength(2);

      const third = await room.fetch(new Request(wsUrl));
      const problem = await problemOf(third);
      expect(third.status).toBe(409);
      expect(third.headers.get('content-type')).toContain('application/problem+json');
      expect(problem.type).toBe('about:blank');
      expect(problem.title).toBe('Room full');
      expect(problem.status).toBe(409);
    });

    it('rejects an init with a malformed sid', async () => {
      const { room } = setup();

      const response = await init(room, 'not-a-sid');
      const problem = await problemOf(response);

      expect(response.status).toBe(400);
      expect(problem.title).toBe('Invalid sid');
      expect(problem.status).toBe(400);
    });

    it('rejects an initiator with a mismatched sid', async () => {
      const { room } = setup();
      const sid = sidFixture();

      await init(room, sid);
      const response = await room.fetch(new Request(`${wsUrl}?sid=wrong`));
      const problem = await problemOf(response);

      expect(response.status).toBe(403);
      expect(problem.title).toBe('Forbidden');
      expect(problem.status).toBe(403);
    });

    it('rejects a connection before the room is initialized', async () => {
      const { room } = setup();
      const response = await room.fetch(new Request(wsUrl));
      const problem = await problemOf(response);

      expect(response.status).toBe(404);
      expect(problem.title).toBe('Not found');
      expect(problem.status).toBe(404);
    });

    it('kills on a protocol version mismatch', async () => {
      const { state, room } = setup();
      const sid = sidFixture();

      await init(room, sid);
      await room.fetch(new Request(`${wsUrl}?sid=${sid}`));
      await room.fetch(new Request(wsUrl));
      const responder = socketFor(state, 'responder');

      await room.webSocketMessage(
        responder as unknown as WebSocket,
        JSON.stringify({ type: 'join', protocol: 999 }),
      );
      expect(responder.sent).toContain(
        JSON.stringify({ type: 'error', code: 'protocol-mismatch' }),
      );
      expect(state.storage.deletedAll).toBe(true);
    });

    it('kills on a malformed message', async () => {
      const { state, room } = setup();
      const sid = sidFixture();

      await init(room, sid);
      await room.fetch(new Request(`${wsUrl}?sid=${sid}`));
      const initiator = socketFor(state, 'initiator');

      await room.webSocketMessage(initiator as unknown as WebSocket, 'not json');
      expect(state.storage.deletedAll).toBe(true);
    });

    it('kills and notifies on expiry', async () => {
      vi.useFakeTimers({ now: START });
      const { state, room } = setup({ ROOM_TTL_MS: '60000' });
      const { initiator, responder } = await connectBoth(room, state, sidFixture());

      vi.setSystemTime(START.getTime() + 60_000);
      await room.alarm();
      expect(initiator.sent).toContain(JSON.stringify({ type: 'error', code: 'room-expired' }));
      expect(responder.sent).toContain(JSON.stringify({ type: 'error', code: 'room-expired' }));
      expect(state.storage.deletedAll).toBe(true);
    });

    it('keeps the room when both sockets answered recently', async () => {
      vi.useFakeTimers({ now: START });
      const { state, room } = setup({ ROOM_TTL_MS: '60000' });
      const { initiator, responder } = await connectBoth(room, state, sidFixture());
      state.setWebSocketAutoResponseTimestamp(initiator, START);
      state.setWebSocketAutoResponseTimestamp(responder, START);

      vi.setSystemTime(START.getTime() + RELAY_KEEPALIVE.checkMs);
      await room.alarm();

      expect(state.storage.deletedAll).toBe(false);
      expect(state.storage.alarm).toBe(START.getTime() + RELAY_KEEPALIVE.checkMs * 2);
    });

    it('keeps the room when a socket never pinged', async () => {
      vi.useFakeTimers({ now: START });
      const { state, room } = setup({ ROOM_TTL_MS: '60000' });
      await connectBoth(room, state, sidFixture());

      vi.setSystemTime(START.getTime() + RELAY_KEEPALIVE.staleMs * 2);
      await room.alarm();

      expect(state.storage.deletedAll).toBe(false);
      expect(state.storage.alarm).toBe(
        START.getTime() + RELAY_KEEPALIVE.staleMs * 2 + RELAY_KEEPALIVE.checkMs,
      );
    });

    it('refuses rejoin after the room ends', async () => {
      const { state, room } = setup();
      const sid = sidFixture();

      await init(room, sid);
      await room.fetch(new Request(`${wsUrl}?sid=${sid}`));
      await room.fetch(new Request(wsUrl));
      const initiator = socketFor(state, 'initiator');

      await room.webSocketClose(initiator as unknown as WebSocket);
      expect((await room.fetch(new Request(wsUrl))).status).toBe(404);
    });
  });

  describe('regressions', () => {
    it('kills the room and tells the survivor when a socket stops answering', async () => {
      vi.useFakeTimers({ now: START });
      const { state, room } = setup({ ROOM_TTL_MS: '60000' });
      const { initiator, responder } = await connectBoth(room, state, sidFixture());
      state.setWebSocketAutoResponseTimestamp(initiator, START);
      state.setWebSocketAutoResponseTimestamp(
        responder,
        new Date(START.getTime() - RELAY_KEEPALIVE.staleMs),
      );

      vi.setSystemTime(START.getTime() + RELAY_KEEPALIVE.checkMs);
      await room.alarm();

      expect(initiator.sent).toContain(JSON.stringify({ type: 'error', code: 'peer-failed' }));
      expect(initiator.closed).toBe(true);
      expect(responder.closed).toBe(true);
      expect(state.storage.deletedAll).toBe(true);
      expect(state.storage.alarm).toBeNull();
    });
  });
});
