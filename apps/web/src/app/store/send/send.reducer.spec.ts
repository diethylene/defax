import type { FileMetadata } from '@contract/signal/file-metadata.model';
import type { Identity } from '@contract/signal/identity.model';
import { roomIdFromValue } from '@contract/signal/room-id.model';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { SendActions } from './send.actions';
import { initialSendState, type SendState, sendFeature } from './send.reducer';

/** A valid room code for the tests. */
const roomId = roomIdFromValue(0);

const peerIdentity: Identity = {
  browser: 'Firefox 121',
  os: 'Windows',
  timeZone: 'Europe/London',
  language: 'en-GB',
};

const metadata: FileMetadata = {
  name: 'report.pdf',
  size: 3,
  mime: 'application/pdf',
  extension: 'pdf',
  lastModified: 1_700_000_000_000,
};

const file = new File(['abc'], 'report.pdf', {
  type: 'application/pdf',
  lastModified: 1_700_000_000_000,
});

const reduce = (state: SendState, ...actions: Parameters<typeof sendFeature.reducer>[1][]) =>
  actions.reduce(sendFeature.reducer, state);

const awaiting: SendState = reduce(
  initialSendState,
  SendActions.fileSelected({ file }),
  SendActions.roomCreated({ roomId }),
  SendActions.passwordGenerated({ password: 'pw' }),
);

const approved: SendState = reduce(
  awaiting,
  SendActions.sasComputed({ sas: '123456', peerIdentity }),
);

/** The send while bytes are moving. */
const transferring: SendState = reduce(approved, SendActions.transferStarted({ total: 3 }));

/** The send once the data channel is open. */
const channelOpen: SendState = reduce(transferring, SendActions.transferConnected());

/** The send while the receiver checks the digest. */
const verifying: SendState = reduce(transferring, SendActions.transferComplete());

/** A finished send. */
const done: SendState = reduce(verifying, SendActions.transferVerified({ elapsed: 1500 }));

/** A send that already stopped. */
const failedSend: SendState = reduce(awaiting, SendActions.handshakeFailed());

/** Phases a loss still ends, because the channel has not opened. */
const activeSends = [awaiting, approved, transferring] as const;

/** Phases a loss leaves alone, because the channel is already open. */
const establishedSends = [channelOpen, verifying] as const;

/** Phases a loss leaves alone. */
const inactiveSends = [initialSendState, done, failedSend] as const;

describe('sendFeature.reducer', () => {
  describe('success', () => {
    it('moves to AwaitingPeer when a file is selected', () => {
      const next = sendFeature.reducer(initialSendState, SendActions.fileSelected({ file }));

      expect(next.status).toEqual({
        _tag: 'AwaitingPeer',
        file,
        metadata,
        password: '',
        hash: { _tag: 'Idle' },
      });
    });

    it('stores the metadata derived from the selected file', () => {
      const chosen = new File(['hello'], 'notes.txt', {
        type: 'text/plain',
        lastModified: 1_700_000_000_000,
      });

      const next = sendFeature.reducer(
        initialSendState,
        SendActions.fileSelected({ file: chosen }),
      );

      expect(next.status).toMatchObject({
        _tag: 'AwaitingPeer',
        metadata: {
          name: 'notes.txt',
          size: 5,
          mime: 'text/plain',
          extension: 'txt',
          lastModified: 1_700_000_000_000,
        },
      });
    });

    it('records the room and password while awaiting the peer', () => {
      expect(awaiting.status).toMatchObject({
        _tag: 'AwaitingPeer',
        roomId,
        password: 'pw',
      });
    });

    it('moves to SasConfirm with the sas and peer identity', () => {
      expect(approved.status).toMatchObject({
        _tag: 'SasConfirm',
        sas: '123456',
        peerIdentity,
        file,
        metadata,
      });
    });

    it('tracks hash progress and completion', () => {
      const hashing = reduce(
        awaiting,
        SendActions.hashStarted(),
        SendActions.hashProgress({ processed: 2 }),
      );
      const complete = reduce(hashing, SendActions.hashComplete({ digest: 'abc' }));

      expect(hashing.status).toMatchObject({
        hash: { _tag: 'Hashing', progress: 2 },
      });
      expect(complete.status).toMatchObject({
        hash: { _tag: 'Complete', digest: 'abc' },
      });
    });

    it('moves through the transfer states to Done with the duration', () => {
      const transferring = reduce(
        approved,
        SendActions.hashComplete({ digest: 'abc' }),
        SendActions.transferStarted({ total: 3 }),
        SendActions.transferProgress({ sent: 3 }),
      );
      const verifying = reduce(transferring, SendActions.transferComplete());
      const done = reduce(verifying, SendActions.transferVerified({ elapsed: 1500 }));

      expect(transferring.status).toMatchObject({
        _tag: 'Transferring',
        sent: 3,
        total: 3,
        route: 'direct',
        hash: { _tag: 'Complete', digest: 'abc' },
      });
      expect(verifying.status._tag).toBe('Verifying');
      expect(done.status).toMatchObject({
        _tag: 'Done',
        sent: 3,
        total: 3,
        route: 'direct',
        durationMs: 1500,
      });
    });

    it('records the route the channel reports on every transfer state', () => {
      const transferring = reduce(approved, SendActions.transferStarted({ total: 3 }));
      const routed = reduce(transferring, SendActions.transferRouted({ route: 'relay' }));
      const verifying = reduce(routed, SendActions.transferComplete());
      const done = reduce(verifying, SendActions.transferVerified({ elapsed: 1500 }));

      expect(routed.status).toMatchObject({ _tag: 'Transferring', route: 'relay' });
      expect(verifying.status).toMatchObject({ _tag: 'Verifying', route: 'relay' });
      expect(done.status).toMatchObject({ _tag: 'Done', route: 'relay' });
    });
  });

  describe('invariants', () => {
    it('ignores a room created before a file is selected', () => {
      const next = sendFeature.reducer(initialSendState, SendActions.roomCreated({ roomId }));

      expect(next).toEqual(initialSendState);
    });

    it('ignores a sas before the room is created', () => {
      const selected = sendFeature.reducer(initialSendState, SendActions.fileSelected({ file }));
      const next = sendFeature.reducer(
        selected,
        SendActions.sasComputed({ sas: '123456', peerIdentity }),
      );

      expect(next).toEqual(selected);
    });

    it('ignores a route before the transfer starts', () => {
      const next = reduce(approved, SendActions.transferRouted({ route: 'relay' }));

      expect(next).toEqual(approved);
    });

    it('moves to Failed with the handshake tag', () => {
      const next = reduce(awaiting, SendActions.handshakeFailed());

      expect(next.status).toEqual({
        _tag: 'Failed',
        error: 'handshake-failed',
      });
    });

    it('moves to Failed with the room tag', () => {
      const next = reduce(awaiting, SendActions.roomFailed());

      expect(next.status).toEqual({ _tag: 'Failed', error: 'room-failed' });
    });

    it('moves to Failed with the hash tag', () => {
      const next = reduce(awaiting, SendActions.hashFailed());

      expect(next.status).toEqual({ _tag: 'Failed', error: 'hash-failed' });
    });

    it('moves to Failed with the transfer tag', () => {
      const next = reduce(approved, SendActions.transferFailed({ error: 'transfer-failed' }));

      expect(next.status).toEqual({
        _tag: 'Failed',
        error: 'transfer-failed',
      });
    });

    it('returns to Idle on reset', () => {
      const next = reduce(approved, SendActions.reset());

      expect(next).toEqual(initialSendState);
    });

    it('leaves a send with an open channel running when signaling is lost', () => {
      const next = sendFeature.reducer(
        channelOpen,
        SendActions.connectionLost({ reason: 'connection-lost' }),
      );

      expect(next).toEqual(channelOpen);
    });

    it('still fails a send whose channel has not opened when signaling is lost', () => {
      const next = sendFeature.reducer(
        transferring,
        SendActions.connectionLost({ reason: 'connection-lost' }),
      );

      expect(next.status).toEqual({ _tag: 'Failed', error: 'connection-lost' });
    });

    it('leaves every phase with an open channel running when the connection is lost', () => {
      fc.assert(
        fc.property(
          fc.constantFrom(...establishedSends),
          fc.constantFrom('peer-lost', 'room-expired', 'connection-lost'),
          (state, reason) => {
            const next = sendFeature.reducer(state, SendActions.connectionLost({ reason }));

            expect(next).toEqual(state);
          },
        ),
        { seed: 42 },
      );
    });

    it('fails every running phase with peer-lost when the peer leaves', () => {
      fc.assert(
        fc.property(fc.constantFrom(...activeSends), (state) => {
          const next = sendFeature.reducer(
            state,
            SendActions.connectionLost({ reason: 'peer-lost' }),
          );

          expect(next.status).toEqual({ _tag: 'Failed', error: 'peer-lost' });
        }),
        { seed: 42 },
      );
    });

    it('fails every running phase with room-expired when the room expires', () => {
      fc.assert(
        fc.property(fc.constantFrom(...activeSends), (state) => {
          const next = sendFeature.reducer(
            state,
            SendActions.connectionLost({ reason: 'room-expired' }),
          );

          expect(next.status).toEqual({ _tag: 'Failed', error: 'room-expired' });
        }),
        { seed: 42 },
      );
    });

    it('fails every running phase with connection-lost when the relay drops', () => {
      fc.assert(
        fc.property(fc.constantFrom(...activeSends), (state) => {
          const next = sendFeature.reducer(
            state,
            SendActions.connectionLost({ reason: 'connection-lost' }),
          );

          expect(next.status).toEqual({ _tag: 'Failed', error: 'connection-lost' });
        }),
        { seed: 42 },
      );
    });

    it('leaves Idle, Done and Failed unchanged when the connection is lost', () => {
      fc.assert(
        fc.property(
          fc.constantFrom(...inactiveSends),
          fc.constantFrom('peer-lost', 'room-expired', 'connection-lost'),
          (state, reason) => {
            const next = sendFeature.reducer(state, SendActions.connectionLost({ reason }));

            expect(next).toEqual(state);
          },
        ),
        { seed: 42 },
      );
    });
  });

  describe('regressions', () => {
    it('ignores a peer loss that arrives after the send reached Done', () => {
      const next = sendFeature.reducer(done, SendActions.transferFailed({ error: 'peer-lost' }));

      expect(next).toEqual(done);
    });
  });
});
