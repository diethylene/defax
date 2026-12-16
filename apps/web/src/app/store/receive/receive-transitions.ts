import type { FileMetadata } from '@contract/signal/file-metadata.model';
import type { Identity } from '@contract/signal/identity.model';
import type { TransferRoute } from '@web/core/interfaces/transfer.interface';
import type { SignalLoss } from '@web/core/types/signal-loss.type';
import type { ReceiveCode } from '@web/core/utils/passcode.util';
import * as Match from 'effect/Match';
import * as Option from 'effect/Option';

/** Why a receive stopped, at the granularity the UI reports. */
export type ReceiveErrorTag =
  | 'handshake-failed'
  | 'transfer-failed'
  | 'verification-failed'
  | 'storage-full'
  | 'missing-metadata'
  | 'peer-lost'
  | 'connection-lost'
  | 'room-expired';

/** Bytes received so far and how the file is travelling. */
export interface ReceiveProgress {
  /** Bytes stored so far. */
  readonly received: number;
  /** Bytes the sender announced. */
  readonly total: number;
  /** Path the bytes travel. */
  readonly route: TransferRoute;
}

/** Where a receive stands. */
export type ReceiveStatus =
  | { readonly _tag: 'Idle' }
  | { readonly _tag: 'Connecting'; readonly code: ReceiveCode }
  | {
      readonly _tag: 'Confirming';
      readonly sas: string;
      readonly peerIdentity: Identity;
      readonly file: FileMetadata | undefined;
      readonly digest: string | undefined;
    }
  | {
      readonly _tag: 'Transferring';
      /** Whether the data channel is still being negotiated or already open. */
      readonly channel: 'opening' | 'open';
      readonly file: FileMetadata;
      readonly peerIdentity: Identity;
      readonly digest: string;
      readonly progress: ReceiveProgress;
    }
  | {
      readonly _tag: 'Verifying';
      readonly file: FileMetadata;
      readonly peerIdentity: Identity;
      readonly digest: string;
      readonly progress: ReceiveProgress;
    }
  | {
      readonly _tag: 'Done';
      readonly file: FileMetadata;
      readonly peerIdentity: Identity;
      readonly digest: string;
      readonly route: TransferRoute;
      readonly elapsedMs: number;
    }
  | { readonly _tag: 'Failed'; readonly error: ReceiveErrorTag };

/** Status waiting for the user to accept the file. */
type ConfirmingReceive = Extract<ReceiveStatus, { _tag: 'Confirming' }>;

/** File and digest a transfer needs before it can start. */
interface ReceiveReady {
  /** Metadata the sender announced. */
  readonly file: FileMetadata;
  /** Digest the sender announced. */
  readonly digest: string;
}

/** Progress of a transfer that has not reported its first byte yet. */
const freshProgress: ReceiveProgress = { received: 0, total: 0, route: 'direct' };

/** Status of a receive that is moving a file. */
export type ActiveReceive = Extract<ReceiveStatus, { _tag: 'Transferring' | 'Verifying' }>;

/**
 * Narrows a status to one that is moving a file.
 * @param status Current receive status.
 * @returns The status while a transfer runs, or none.
 */
export const activeOf = (status: ReceiveStatus): ActiveReceive | undefined =>
  Match.value(status).pipe(
    Match.when({ _tag: 'Transferring' }, (active) => active),
    Match.when({ _tag: 'Verifying' }, (active) => active),
    Match.orElse(() => undefined),
  );

/**
 * Builds a failed status.
 * @param error Why the receive stopped.
 * @returns Failed status carrying the tag.
 */
export const failed = (error: ReceiveErrorTag): ReceiveStatus => ({ _tag: 'Failed', error });

/**
 * Fails a status that is still running.
 * @param status Current receive status.
 * @param error Why the receive stopped.
 * @returns Failed status, or the status unchanged once it finished or never started.
 */
export const withFailure = (status: ReceiveStatus, error: ReceiveErrorTag): ReceiveStatus =>
  Match.value(status).pipe(
    Match.tag('Connecting', 'Confirming', 'Transferring', 'Verifying', () => failed(error)),
    Match.orElse(() => status),
  );

/**
 * Fails a receive that still depends on the signaling connection.
 * @param status Current receive status.
 * @param reason Why the signaling connection went away.
 * @returns Failed status, or the status unchanged once the channel is open or the receive finished.
 */
export const withSignalLoss = (status: ReceiveStatus, reason: SignalLoss): ReceiveStatus =>
  Match.value(status).pipe(
    Match.tag('Connecting', 'Confirming', () => failed(reason)),
    Match.when({ _tag: 'Transferring', channel: 'opening' }, () => failed(reason)),
    Match.orElse(() => status),
  );

/**
 * Reads the file and digest from a confirming status.
 * @param confirming Status waiting for the user to accept.
 * @returns Both values, or none while one is still missing.
 */
const ready = (confirming: ConfirmingReceive): Option.Option<ReceiveReady> =>
  Option.all({
    file: Option.fromNullishOr(confirming.file),
    digest: Option.fromNullishOr(confirming.digest),
  });

/**
 * Moves a confirming status to transferring once the file and digest are known.
 * @param confirming Status waiting for the user to accept.
 * @returns Transferring status, or Failed when metadata is missing.
 */
export const startable = (confirming: ConfirmingReceive): ReceiveStatus =>
  Option.match(ready(confirming), {
    onNone: () => failed('missing-metadata'),
    onSome: ({ file, digest }) => ({
      _tag: 'Transferring',
      channel: 'opening',
      file,
      peerIdentity: confirming.peerIdentity,
      digest,
      progress: freshProgress,
    }),
  });

/**
 * Records the digest on a confirming status.
 * @param status Current status.
 * @param digest Digest the sender announced.
 * @returns Status with the digest recorded, or the status unchanged.
 */
export const withDigest = (status: ReceiveStatus, digest: string): ReceiveStatus =>
  Match.value(status).pipe(
    Match.when({ _tag: 'Confirming' }, (confirming) => ({ ...confirming, digest })),
    Match.orElse(() => status),
  );

/**
 * Moves a confirming status to transferring when the user accepts.
 * @param status Current status.
 * @returns Transferring status, or the status unchanged.
 */
export const accepted = (status: ReceiveStatus): ReceiveStatus =>
  Match.value(status).pipe(
    Match.when({ _tag: 'Confirming' }, startable),
    Match.orElse(() => status),
  );

/**
 * Records the path the bytes travel on a running transfer.
 * @param status Current status.
 * @param route Route the channel negotiated.
 * @returns Status with the route recorded, or the status unchanged.
 */
export const routed = (status: ReceiveStatus, route: TransferRoute): ReceiveStatus =>
  Match.value(status).pipe(
    Match.tag('Transferring', 'Verifying', (active) => ({
      ...active,
      progress: { ...active.progress, route },
    })),
    Match.orElse(() => status),
  );

/**
 * Marks the data channel as open on a transferring status.
 * @param status Current status.
 * @returns Status with the channel open, or the status unchanged.
 */
export const channelOpened = (status: ReceiveStatus): ReceiveStatus =>
  Match.value(status).pipe(
    Match.when(
      { _tag: 'Transferring' },
      (active): ReceiveStatus => ({ ...active, channel: 'open' }),
    ),
    Match.orElse(() => status),
  );

/**
 * Records the announced byte count on a transferring status.
 * @param status Current status.
 * @param total Bytes the sender announced.
 * @returns Status with the total recorded, or the status unchanged.
 */
export const started = (status: ReceiveStatus, total: number): ReceiveStatus =>
  Match.value(status).pipe(
    Match.when({ _tag: 'Transferring' }, (active) => ({
      ...active,
      progress: { ...active.progress, total },
    })),
    Match.orElse(() => status),
  );

/**
 * Records received bytes on a transferring status.
 * @param status Current status.
 * @param received Bytes stored so far.
 * @returns Status with the count recorded, or the status unchanged.
 */
export const progressed = (status: ReceiveStatus, received: number): ReceiveStatus =>
  Match.value(status).pipe(
    Match.when({ _tag: 'Transferring' }, (active) => ({
      ...active,
      progress: { ...active.progress, received },
    })),
    Match.orElse(() => status),
  );

/**
 * Moves a transferring status to verifying once every byte has arrived.
 * @param status Current status.
 * @returns Verifying status, or the status unchanged.
 */
export const completed = (status: ReceiveStatus): ReceiveStatus =>
  Match.value(status).pipe(
    Match.when(
      { _tag: 'Transferring' },
      ({ channel: _channel, ...active }): ReceiveStatus => ({
        ...active,
        _tag: 'Verifying',
      }),
    ),
    Match.orElse(() => status),
  );

/**
 * Moves a verifying status to done with the time the transfer took.
 * @param status Current status.
 * @param elapsedMs Milliseconds from the first event to verification.
 * @returns Done status, or the status unchanged.
 */
export const verified = (status: ReceiveStatus, elapsedMs: number): ReceiveStatus =>
  Match.value(status).pipe(
    Match.when(
      { _tag: 'Verifying' },
      (active): ReceiveStatus => ({
        _tag: 'Done',
        file: active.file,
        peerIdentity: active.peerIdentity,
        digest: active.digest,
        route: active.progress.route,
        elapsedMs,
      }),
    ),
    Match.orElse(() => status),
  );
