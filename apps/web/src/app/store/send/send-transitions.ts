import type { FileMetadata } from '@contract/signal/file-metadata.model';
import type { Identity } from '@contract/signal/identity.model';
import type { RoomId } from '@contract/signal/room-id.model';
import type { TransferRoute } from '@web/core/interfaces/transfer.interface';
import type { SignalLoss } from '@web/core/types/signal-loss.type';
import * as Match from 'effect/Match';
import * as Option from 'effect/Option';

/** Progress of the file hash computed while the receiver is matched. */
export type HashStatus =
  | { readonly _tag: 'Idle' }
  | { readonly _tag: 'Hashing'; readonly progress: number }
  | { readonly _tag: 'Complete'; readonly digest: string };

/** Why a send stopped. */
export type SendErrorTag =
  | 'handshake-failed'
  | 'hash-failed'
  | 'room-failed'
  | 'transfer-failed'
  | 'verification-failed'
  | 'peer-lost'
  | 'connection-lost'
  | 'room-expired';

/** Everything the sender knows once the receiver is matched. */
interface MatchedSend {
  /** File being sent. */
  readonly file: File;
  /** Metadata announced to the receiver. */
  readonly metadata: FileMetadata;
  /** Room both peers joined. */
  readonly roomId: RoomId;
  /** Password that opens the room. */
  readonly password: string;
  /** Short authentication string both peers compare. */
  readonly sas: string;
  /** Details the receiver sent about itself. */
  readonly peerIdentity: Identity;
  /** Progress of the file hash. */
  readonly hash: HashStatus;
}

/** Bytes moved so far out of the total. */
interface TransferProgress {
  /** Bytes already sent. */
  readonly sent: number;
  /** Bytes the file holds. */
  readonly total: number;
  /** Path the bytes travel. */
  readonly route: TransferRoute;
}

/** Where the send stands. */
export type SendStatus =
  | { readonly _tag: 'Idle' }
  | {
      readonly _tag: 'AwaitingPeer';
      readonly file: File;
      readonly metadata: FileMetadata;
      /** Room both peers joined, absent until the session is created. */
      readonly roomId?: RoomId;
      readonly password: string;
      readonly hash: HashStatus;
    }
  | ({ readonly _tag: 'SasConfirm' } & MatchedSend)
  | ({
      readonly _tag: 'Transferring';
      /** Whether the data channel is still being negotiated or already open. */
      readonly channel: 'opening' | 'open';
    } & MatchedSend &
      TransferProgress)
  | ({ readonly _tag: 'Verifying' } & MatchedSend & TransferProgress)
  | ({
      readonly _tag: 'Done';
    } & MatchedSend &
      TransferProgress & { readonly durationMs: number })
  | { readonly _tag: 'Failed'; readonly error: SendErrorTag };

/**
 * Builds a failed status.
 * @param error Why the send stopped.
 * @returns Failed status carrying the tag.
 */
export const failed = (error: SendErrorTag): SendStatus => ({ _tag: 'Failed', error });

/**
 * Fails a status that is still running.
 * @param status Current send status.
 * @param error Why the send stopped.
 * @returns Failed status, or the status unchanged once it finished or never started.
 */
export const withFailure = (status: SendStatus, error: SendErrorTag): SendStatus =>
  Match.value(status).pipe(
    Match.tag('AwaitingPeer', 'SasConfirm', 'Transferring', 'Verifying', () => failed(error)),
    Match.orElse(() => status),
  );

/**
 * Fails a send that still depends on the signaling connection.
 * @param status Current send status.
 * @param reason Why the signaling connection went away.
 * @returns Failed status, or the status unchanged once the channel is open or the send finished.
 */
export const withSignalLoss = (status: SendStatus, reason: SignalLoss): SendStatus =>
  Match.value(status).pipe(
    Match.tag('AwaitingPeer', 'SasConfirm', () => failed(reason)),
    Match.when({ _tag: 'Transferring', channel: 'opening' }, () => failed(reason)),
    Match.orElse(() => status),
  );

/**
 * Applies a hash update to every status that carries a hash.
 * @param status Current send status.
 * @param hash Hash status to store.
 * @returns The status with the new hash, or the status unchanged.
 */
export const withHash = (status: SendStatus, hash: HashStatus): SendStatus =>
  Match.value(status).pipe(
    Match.tag('AwaitingPeer', 'SasConfirm', 'Transferring', 'Verifying', 'Done', (current) => ({
      ...current,
      hash,
    })),
    Match.orElse(() => status),
  );

/**
 * Stores the room id while the peer is still awaited.
 * @param status Current send status.
 * @param roomId Room the sender created.
 * @returns The status with the room id, or the status unchanged.
 */
export const withRoom = (status: SendStatus, roomId: RoomId): SendStatus =>
  Match.value(status).pipe(
    Match.tag('AwaitingPeer', (current) => ({ ...current, roomId })),
    Match.orElse(() => status),
  );

/**
 * Stores the password while the peer is still awaited.
 * @param status Current send status.
 * @param password Password that opens the room.
 * @returns The status with the password, or the status unchanged.
 */
export const withPassword = (status: SendStatus, password: string): SendStatus =>
  Match.value(status).pipe(
    Match.tag('AwaitingPeer', (current) => ({ ...current, password })),
    Match.orElse(() => status),
  );

/**
 * Moves an awaited peer to the confirmation step once the sas is known.
 * @param status Current send status.
 * @param sas Short authentication string both peers compare.
 * @param peerIdentity Details the receiver sent about itself.
 * @returns The confirmation status, or the status unchanged.
 */
export const withSas = (status: SendStatus, sas: string, peerIdentity: Identity): SendStatus =>
  Match.value(status).pipe(
    Match.tag('AwaitingPeer', (current) =>
      Option.match(Option.fromUndefinedOr(current.roomId), {
        onNone: () => status,
        onSome: (roomId) => ({
          ...current,
          _tag: 'SasConfirm' as const,
          roomId,
          sas,
          peerIdentity,
        }),
      }),
    ),
    Match.orElse(() => status),
  );

/**
 * Moves a confirmed send to transferring once the receiver answers.
 * @param status Current send status.
 * @param total Bytes the file holds.
 * @returns The transferring status, or the status unchanged.
 */
export const withTransferStarted = (status: SendStatus, total: number): SendStatus =>
  Match.value(status).pipe(
    Match.tag('SasConfirm', (current) => ({
      ...current,
      _tag: 'Transferring' as const,
      channel: 'opening' as const,
      sent: 0,
      total,
      route: 'direct' as const,
    })),
    Match.orElse(() => status),
  );

/**
 * Marks the data channel as open on a transferring status.
 * @param status Current send status.
 * @returns Status with the channel open, or the status unchanged.
 */
export const withChannelOpen = (status: SendStatus): SendStatus =>
  Match.value(status).pipe(
    Match.when(
      { _tag: 'Transferring' },
      (current): SendStatus => ({ ...current, channel: 'open' }),
    ),
    Match.orElse(() => status),
  );

/**
 * Records the path the bytes travel on a running or finished transfer.
 * @param status Current send status.
 * @param route Route the channel negotiated.
 * @returns The status with the route recorded, or the status unchanged.
 */
export const withTransferRoute = (status: SendStatus, route: TransferRoute): SendStatus =>
  Match.value(status).pipe(
    Match.tag('Transferring', 'Verifying', 'Done', (current) => ({ ...current, route })),
    Match.orElse(() => status),
  );

/**
 * Records the bytes sent so far on a transferring status.
 * @param status Current send status.
 * @param sent Bytes already sent.
 * @returns The status with the count recorded, or the status unchanged.
 */
export const withTransferProgress = (status: SendStatus, sent: number): SendStatus =>
  Match.value(status).pipe(
    Match.tag('Transferring', (current) => ({ ...current, sent })),
    Match.orElse(() => status),
  );

/**
 * Drops the channel flag a transferring status alone carries.
 * @param status Transferring status.
 * @returns The status without its channel flag.
 */
const withoutChannel = <T extends { readonly channel: 'opening' | 'open' }>(
  status: T,
): Omit<T, 'channel'> => {
  const { channel: _channel, ...rest } = status;
  return rest;
};

/**
 * Moves a transferring status to verifying once every byte has left.
 * @param status Current send status.
 * @returns The verifying status, or the status unchanged.
 */
export const withTransferComplete = (status: SendStatus): SendStatus =>
  Match.value(status).pipe(
    Match.tag('Transferring', (current) => ({
      ...withoutChannel(current),
      _tag: 'Verifying' as const,
    })),
    Match.orElse(() => status),
  );

/**
 * Marks the transfer as verified and finished.
 * @param status Current send status.
 * @param durationMs Time the transfer took.
 * @returns The done status, or the status unchanged.
 */
export const withVerified = (status: SendStatus, durationMs: number): SendStatus =>
  Match.value(status).pipe(
    Match.tag('Transferring', (current) => ({
      ...withoutChannel(current),
      _tag: 'Done' as const,
      durationMs,
    })),
    Match.tag('Verifying', (current) => ({
      ...current,
      _tag: 'Done' as const,
      durationMs,
    })),
    Match.orElse(() => status),
  );
