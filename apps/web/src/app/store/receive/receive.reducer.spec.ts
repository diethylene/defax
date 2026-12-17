import type { FileMetadata } from '@contract/signal/file-metadata.model';
import type { Identity } from '@contract/signal/identity.model';
import { decodeRoomId } from '@contract/signal/room-id.model';
import type { ReceiveCode } from '@web/core/utils/passcode.util';
import * as Option from 'effect/Option';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { ReceiveActions } from './receive.actions';
import { initialReceiveState, type ReceiveState, receiveFeature } from './receive.reducer';

const peerIdentity: Identity = {
  browser: 'Firefox 121',
  os: 'Windows',
  timeZone: 'Europe/London',
  language: 'en-GB',
};

const file: FileMetadata = {
  name: 'report.pdf',
  size: 12345,
  mime: 'application/pdf',
  extension: 'pdf',
  lastModified: 1700000000000,
};

const digest = 'a1b2c3';

const code: ReceiveCode = {
  roomId: Option.getOrThrow(decodeRoomId('123456')),
  password: 'apple-bird',
};

const connecting: ReceiveState = receiveFeature.reducer(
  initialReceiveState,
  ReceiveActions.codeEntered({ code }),
);

const confirming: ReceiveState = receiveFeature.reducer(
  connecting,
  ReceiveActions.sasComputed({ sas: '654321', peerIdentity, file }),
);

const confirmingWithDigest: ReceiveState = receiveFeature.reducer(
  confirming,
  ReceiveActions.digestReceived({ digest }),
);

const transferring: ReceiveState = receiveFeature.reducer(
  confirmingWithDigest,
  ReceiveActions.accepted(),
);

/** The receive once the data channel is open. */
const channelOpen: ReceiveState = receiveFeature.reducer(
  transferring,
  ReceiveActions.transferConnected(),
);

/** The receive once the announced total is known. */
const started: ReceiveState = receiveFeature.reducer(
  transferring,
  ReceiveActions.transferStarted({ total: 12345 }),
);

/** The receive while the digest is checked. */
const verifying: ReceiveState = receiveFeature.reducer(started, ReceiveActions.transferComplete());

/** A finished receive. */
const done: ReceiveState = receiveFeature.reducer(
  verifying,
  ReceiveActions.transferVerified({ elapsed: 4200 }),
);

/** A receive that already stopped. */
const failedReceive: ReceiveState = receiveFeature.reducer(
  connecting,
  ReceiveActions.handshakeFailed(),
);

/** Phases a loss still ends, because the channel has not opened. */
const activeReceives = [connecting, confirming, transferring] as const;

/** Phases a loss leaves alone, because the channel is already open. */
const establishedReceives = [channelOpen, verifying] as const;

/** Phases a loss leaves alone. */
const inactiveReceives = [initialReceiveState, done, failedReceive] as const;

describe('receiveFeature.reducer', () => {
  describe('success', () => {
    it('records the sas, peer and file and moves to Confirming', () => {
      const next = receiveFeature.reducer(
        connecting,
        ReceiveActions.sasComputed({ sas: '654321', peerIdentity, file }),
      );

      expect(next.status).toEqual({
        _tag: 'Confirming',
        sas: '654321',
        peerIdentity,
        file,
        digest: undefined,
      });
    });

    it('starts transferring with fresh progress when the transfer is accepted', () => {
      expect(transferring.status).toEqual({
        _tag: 'Transferring',
        channel: 'opening',
        file,
        peerIdentity,
        digest,
        progress: { received: 0, total: 0, route: 'direct' },
      });
    });

    it('records the announced total when the transfer starts', () => {
      const next = receiveFeature.reducer(
        transferring,
        ReceiveActions.transferStarted({ total: 12345 }),
      );

      expect(next.status).toEqual({
        _tag: 'Transferring',
        channel: 'opening',
        file,
        peerIdentity,
        digest,
        progress: { received: 0, total: 12345, route: 'direct' },
      });
    });

    it('records received bytes while transferring', () => {
      const started = receiveFeature.reducer(
        transferring,
        ReceiveActions.transferStarted({ total: 12345 }),
      );

      const next = receiveFeature.reducer(
        started,
        ReceiveActions.transferProgress({ received: 4096 }),
      );

      expect(next.status).toEqual({
        _tag: 'Transferring',
        channel: 'opening',
        file,
        peerIdentity,
        digest,
        progress: { received: 4096, total: 12345, route: 'direct' },
      });
    });

    it('records the route the channel reports', () => {
      const next = receiveFeature.reducer(
        transferring,
        ReceiveActions.transferRouted({ route: 'relay' }),
      );

      expect(next.status).toMatchObject({
        _tag: 'Transferring',
        progress: { route: 'relay' },
      });
    });

    it('keeps the route when the transfer completes', () => {
      const routed = receiveFeature.reducer(
        transferring,
        ReceiveActions.transferRouted({ route: 'relay' }),
      );
      const next = receiveFeature.reducer(routed, ReceiveActions.transferComplete());

      expect(next.status).toMatchObject({
        _tag: 'Verifying',
        progress: { route: 'relay' },
      });
    });

    it('records the elapsed time and moves to Done when the file verifies', () => {
      const verifying = receiveFeature.reducer(
        receiveFeature.reducer(transferring, ReceiveActions.transferStarted({ total: 12345 })),
        ReceiveActions.transferComplete(),
      );

      const next = receiveFeature.reducer(
        verifying,
        ReceiveActions.transferVerified({ elapsed: 4200 }),
      );

      expect(next.status).toEqual({
        _tag: 'Done',
        file,
        peerIdentity,
        digest,
        route: 'direct',
        elapsedMs: 4200,
      });
    });
  });

  describe('invariants', () => {
    it('drops the previous status when a code is entered', () => {
      const failed: ReceiveState = receiveFeature.reducer(
        connecting,
        ReceiveActions.handshakeFailed(),
      );

      const next = receiveFeature.reducer(failed, ReceiveActions.codeEntered({ code }));

      expect(next.status).toEqual({ _tag: 'Connecting', code });
    });

    it('fails with handshake-failed when the handshake fails', () => {
      const next = receiveFeature.reducer(connecting, ReceiveActions.handshakeFailed());

      expect(next.status).toEqual({ _tag: 'Failed', error: 'handshake-failed' });
    });

    it('fails with missing-metadata when accepted without a digest', () => {
      const next = receiveFeature.reducer(confirming, ReceiveActions.accepted());

      expect(next.status).toEqual({ _tag: 'Failed', error: 'missing-metadata' });
    });

    it('ignores a route before the transfer starts', () => {
      const next = receiveFeature.reducer(
        confirmingWithDigest,
        ReceiveActions.transferRouted({ route: 'relay' }),
      );

      expect(next).toEqual(confirmingWithDigest);
    });

    it('fails with the tag the transfer carried', () => {
      const next = receiveFeature.reducer(
        transferring,
        ReceiveActions.transferFailed({ error: 'storage-full' }),
      );

      expect(next.status).toEqual({ _tag: 'Failed', error: 'storage-full' });
    });

    it('resets to the initial state', () => {
      expect(receiveFeature.reducer(transferring, ReceiveActions.reset())).toEqual(
        initialReceiveState,
      );
    });

    it('resets to the initial state when disconnected', () => {
      expect(receiveFeature.reducer(transferring, ReceiveActions.disconnect())).toEqual(
        initialReceiveState,
      );
    });

    it('keeps the file, peer and progress when the transfer completes', () => {
      const verifying = receiveFeature.reducer(
        transferring,
        ReceiveActions.transferComplete(),
      ).status;

      expect(verifying).toEqual({
        _tag: 'Verifying',
        file,
        peerIdentity,
        digest,
        progress: { received: 0, total: 0, route: 'direct' },
      });
    });

    it('leaves a receive with an open channel running when signaling is lost', () => {
      const next = receiveFeature.reducer(
        channelOpen,
        ReceiveActions.connectionLost({ reason: 'connection-lost' }),
      );

      expect(next).toEqual(channelOpen);
    });

    it('still fails a receive whose channel has not opened when signaling is lost', () => {
      const next = receiveFeature.reducer(
        transferring,
        ReceiveActions.connectionLost({ reason: 'connection-lost' }),
      );

      expect(next.status).toEqual({ _tag: 'Failed', error: 'connection-lost' });
    });

    it('leaves every phase with an open channel running when the connection is lost', () => {
      fc.assert(
        fc.property(
          fc.constantFrom(...establishedReceives),
          fc.constantFrom('peer-lost', 'room-expired', 'connection-lost'),
          (state, reason) => {
            const next = receiveFeature.reducer(state, ReceiveActions.connectionLost({ reason }));

            expect(next).toEqual(state);
          },
        ),
        { seed: 42 },
      );
    });

    it('fails every running phase with peer-lost when the peer leaves', () => {
      fc.assert(
        fc.property(fc.constantFrom(...activeReceives), (state) => {
          const next = receiveFeature.reducer(
            state,
            ReceiveActions.connectionLost({ reason: 'peer-lost' }),
          );

          expect(next.status).toEqual({ _tag: 'Failed', error: 'peer-lost' });
        }),
        { seed: 42 },
      );
    });

    it('fails every running phase with room-expired when the room expires', () => {
      fc.assert(
        fc.property(fc.constantFrom(...activeReceives), (state) => {
          const next = receiveFeature.reducer(
            state,
            ReceiveActions.connectionLost({ reason: 'room-expired' }),
          );

          expect(next.status).toEqual({ _tag: 'Failed', error: 'room-expired' });
        }),
        { seed: 42 },
      );
    });

    it('fails every running phase with connection-lost when the relay drops', () => {
      fc.assert(
        fc.property(fc.constantFrom(...activeReceives), (state) => {
          const next = receiveFeature.reducer(
            state,
            ReceiveActions.connectionLost({ reason: 'connection-lost' }),
          );

          expect(next.status).toEqual({ _tag: 'Failed', error: 'connection-lost' });
        }),
        { seed: 42 },
      );
    });

    it('leaves Idle, Done and Failed unchanged when the connection is lost', () => {
      fc.assert(
        fc.property(
          fc.constantFrom(...inactiveReceives),
          fc.constantFrom('peer-lost', 'room-expired', 'connection-lost'),
          (state, reason) => {
            const next = receiveFeature.reducer(state, ReceiveActions.connectionLost({ reason }));

            expect(next).toEqual(state);
          },
        ),
        { seed: 42 },
      );
    });
  });

  describe('regressions', () => {
    it('ignores a peer loss that arrives after the receive reached Done', () => {
      const next = receiveFeature.reducer(
        done,
        ReceiveActions.transferFailed({ error: 'peer-lost' }),
      );

      expect(next).toEqual(done);
    });
  });
});
