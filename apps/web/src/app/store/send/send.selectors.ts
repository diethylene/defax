import type { FileMetadata } from '@contract/signal/file-metadata.model';
import type { Identity } from '@contract/signal/identity.model';
import { createSelector } from '@ngrx/store';
import type { TransferRoute } from '@web/core/interfaces/transfer.interface';
import type { TransferErrorCopy } from '@web/core/interfaces/transfer-error-copy.interface';
import * as Match from 'effect/Match';
import type { SendPhase } from '../../features/send/send-phase/send-phase.type';
import { sendFeature } from './send.reducer';
import type { HashStatus, SendErrorTag, SendStatus } from './send-transitions';

/** Status of the send slice. */
export const selectSendStatus = sendFeature.selectStatus;

/** Phase the router shows for each send status. */
export const phaseForStatus = {
  Idle: 'idle',
  AwaitingPeer: 'awaitingPeer',
  SasConfirm: 'sasConfirm',
  Transferring: 'transferring',
  Verifying: 'verifying',
  Done: 'done',
  Failed: 'failed',
} satisfies Record<SendStatus['_tag'], SendPhase>;

/** Phase the router shows for the current send status. */
export const selectSendPhase = createSelector(
  selectSendStatus,
  (status) => phaseForStatus[status._tag],
);

/** Copy for every reason a send can stop. */
export const sendErrorCopy = {
  'handshake-failed': {
    message: "Couldn't connect securely",
    detail:
      "The secure link to the other device couldn't be set up. Check that you both used the same code, then start over.",
  },
  'hash-failed': {
    message: "Couldn't read the file",
    detail:
      "Your browser couldn't read the file to check it. Pick the file again, or try another browser.",
  },
  'room-failed': {
    message: "Couldn't create a transfer code",
    detail:
      "The connection service didn't respond. Check your internet connection, then start over.",
  },
  'transfer-failed': {
    message: 'The transfer was interrupted',
    detail:
      'The connection dropped before the file finished. Keep both devices online, then start over.',
  },
  'verification-failed': {
    message: "The file didn't arrive intact",
    detail:
      "The receiver's copy didn't match yours, so it can't be trusted. Start over to send it again.",
  },
  'peer-lost': {
    message: 'The other device disconnected',
    detail:
      'It closed the page or lost its connection before the transfer finished. Start over when both devices are ready.',
  },
  'connection-lost': {
    message: 'This device lost its connection',
    detail: 'The connection to the server dropped. Check your network, then start over.',
  },
  'room-expired': {
    message: 'The session expired',
    detail: 'Nobody joined before the code expired. Start over to get a new code.',
  },
} satisfies Record<SendErrorTag, TransferErrorCopy>;

/** Copy for the current send failure, or undefined when there is none. */
export const selectSendErrorCopy = createSelector(
  selectSendStatus,
  (status): TransferErrorCopy | undefined =>
    Match.value(status).pipe(
      Match.tag('Failed', ({ error }) => sendErrorCopy[error]),
      Match.orElse(() => undefined),
    ),
);

/**
 * Hash carried by the current status.
 * @param status Current send status.
 * @returns The hash, or Idle when the status carries none.
 */
export const hashOf = (status: SendStatus): HashStatus =>
  Match.value(status).pipe(
    Match.tag(
      'AwaitingPeer',
      'SasConfirm',
      'Transferring',
      'Verifying',
      'Done',
      ({ hash }) => hash,
    ),
    Match.orElse((): HashStatus => ({ _tag: 'Idle' })),
  );

/**
 * Digest carried by the current status.
 * @param status Current send status.
 * @returns The digest, or undefined until the hash completes.
 */
export const hashDigestOf = (status: SendStatus): string | undefined =>
  Match.value(hashOf(status)).pipe(
    Match.tag('Complete', ({ digest }) => digest),
    Match.orElse(() => undefined),
  );

/**
 * File metadata carried by the current status.
 * @param status Current send status.
 * @returns The metadata, or undefined before a file is chosen.
 */
export const metadataOf = (status: SendStatus): FileMetadata | undefined =>
  Match.value(status).pipe(
    Match.tag(
      'AwaitingPeer',
      'SasConfirm',
      'Transferring',
      'Verifying',
      'Done',
      ({ metadata }) => metadata,
    ),
    Match.orElse(() => undefined),
  );

/**
 * Peer details carried by the current status.
 * @param status Current send status.
 * @returns The peer identity, or undefined before the handshake completes.
 */
export const peerIdentityOf = (status: SendStatus): Identity | undefined =>
  Match.value(status).pipe(
    Match.tag(
      'SasConfirm',
      'Transferring',
      'Verifying',
      'Done',
      ({ peerIdentity }) => peerIdentity,
    ),
    Match.orElse(() => undefined),
  );

/**
 * Bytes moved by the current transfer and the path they travel.
 * @param status Current send status.
 * @returns The sent and total bytes plus the route, or undefined before the transfer starts.
 */
export const transferProgressOf = (
  status: SendStatus,
): { readonly sent: number; readonly total: number; readonly route: TransferRoute } | undefined =>
  Match.value(status).pipe(
    Match.tag('Transferring', 'Verifying', 'Done', ({ sent, total, route }) => ({
      sent,
      total,
      route,
    })),
    Match.orElse(() => undefined),
  );

/**
 * Tells whether the receiver is checking the digest.
 * @param status Current send status.
 * @returns True while the transfer is verifying.
 */
export const isVerifying = (status: SendStatus): boolean =>
  Match.value(status).pipe(
    Match.tag('Verifying', () => true),
    Match.orElse(() => false),
  );
