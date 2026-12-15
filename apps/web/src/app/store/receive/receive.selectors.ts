import type { FileMetadata } from '@contract/signal/file-metadata.model';
import { createSelector } from '@ngrx/store';
import type { FileSummary } from '@web/core/interfaces/file-summary.interface';
import type { LiveTransfer } from '@web/core/interfaces/live-transfer.interface';
import type { ProgressTransfer } from '@web/core/interfaces/progress-transfer.interface';
import type { StepperView } from '@web/core/interfaces/stepper-view.interface';
import type { TransferConfirmation } from '@web/core/interfaces/transfer-confirmation.interface';
import type { TransferErrorCopy } from '@web/core/interfaces/transfer-error-copy.interface';
import type { TransferSummary } from '@web/core/interfaces/transfer-summary.interface';
import { toProgressTransfer } from '@web/core/utils/progress-transfer.util';
import { transferMetricsFeature } from '@web/store/transfer-metrics/transfer-metrics.reducer';
import { pipe } from 'effect/Function';
import * as Match from 'effect/Match';
import * as Option from 'effect/Option';
import { receiveFeature } from './receive.reducer';
import type { ReceivePhase } from './receive-phase.type';
import { phaseForStatus } from './receive-phase.util';
import {
  type ActiveReceive,
  activeOf,
  type ReceiveErrorTag,
  type ReceiveStatus,
} from './receive-transitions';

/** Live transfer shown while no file is moving. */
const EMPTY_LIVE: LiveTransfer = {
  transferred: 0,
  total: 0,
  route: undefined,
  verified: false,
  verifying: false,
  fileName: '',
  peerBrowser: '',
  peerOs: '',
};

/** Confirmation shown while no transfer is offered. */
const EMPTY_CONFIRMATION: TransferConfirmation = {
  sas: undefined,
  peerIdentity: undefined,
  file: undefined,
  digest: undefined,
};

/** Summary shown before a transfer finishes. */
const EMPTY_SUMMARY: TransferSummary = {
  fileName: '',
  fileSize: 0,
  peerBrowser: '',
  peerOs: '',
  timeTaken: undefined,
  digest: undefined,
};

/** Whether each running status is checking the arrived file. */
const VERIFYING = { Transferring: false, Verifying: true } as const satisfies Record<
  ActiveReceive['_tag'],
  boolean
>;

/**
 * Reads the name and size of a file.
 * @param file Metadata of the file, or undefined when none is known.
 * @returns Name and size of the file, or undefined when none is known.
 */
const summaryOf = (file: FileMetadata | undefined): FileSummary | undefined =>
  pipe(
    Option.fromUndefinedOr(file),
    Option.map(({ name, size }): FileSummary => ({ name, size })),
    Option.getOrUndefined,
  );

/**
 * Reads the live transfer a status describes.
 * @param status Current receive status.
 * @returns Bytes, route and peers of the running transfer, or the empty transfer outside one.
 */
const liveOf = (status: ReceiveStatus): LiveTransfer =>
  pipe(
    Option.fromUndefinedOr(activeOf(status)),
    Option.map(
      (active): LiveTransfer => ({
        transferred: active.progress.received,
        total: active.progress.total,
        route: active.progress.route,
        // The receiver checks the bytes after the file lands, so the bar never shows 100 early.
        verified: false,
        verifying: VERIFYING[active._tag],
        fileName: active.file.name,
        peerBrowser: active.peerIdentity.browser,
        peerOs: active.peerIdentity.os,
      }),
    ),
    Option.getOrElse(() => EMPTY_LIVE),
  );

/** Copy for every reason a receive can stop. */
export const receiveErrorCopy = {
  'handshake-failed': {
    message: "Couldn't connect securely",
    detail:
      "The secure link to the sender couldn't be set up. Check the code with the sender, then start over.",
  },
  'transfer-failed': {
    message: 'The transfer was interrupted',
    detail:
      'The connection dropped before the file finished. Keep both devices online, then start over.',
  },
  'verification-failed': {
    message: "The file didn't arrive intact",
    detail:
      "Your copy didn't match the sender's, so it can't be trusted. Ask the sender to start over.",
  },
  'storage-full': {
    message: 'Not enough storage space',
    detail: 'This device ran out of space for the file. Free up some space, then start over.',
  },
  'missing-metadata': {
    message: 'The file details were missing',
    detail:
      "The sender didn't share the file's name, size or checksum, so it couldn't be received safely. Ask the sender to start over.",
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
    message: 'The session timed out',
    detail:
      "The connection to the other device wasn't set up in time. Start over to get a new code.",
  },
} satisfies Record<ReceiveErrorTag, TransferErrorCopy>;

/** Copy for the current receive failure, or undefined when there is none. */
export const selectReceiveErrorCopy = createSelector(
  receiveFeature.selectStatus,
  (status): TransferErrorCopy | undefined =>
    Match.value(status).pipe(
      Match.when({ _tag: 'Failed' }, (failed) => receiveErrorCopy[failed.error]),
      Match.orElse(() => undefined),
    ),
);

/** What both peers compare before the transfer starts. */
export const selectReceiveConfirmation = createSelector(
  receiveFeature.selectStatus,
  (status): TransferConfirmation =>
    Match.value(status).pipe(
      Match.when({ _tag: 'Confirming' }, (confirming) => ({
        sas: confirming.sas,
        peerIdentity: confirming.peerIdentity,
        file: summaryOf(confirming.file),
        digest: confirming.digest,
      })),
      Match.orElse(() => EMPTY_CONFIRMATION),
    ),
);

/** Values the progress view shows while a receive runs. */
export const selectReceiveProgress = createSelector(
  receiveFeature.selectStatus,
  transferMetricsFeature.selectSample,
  (status, sample): ProgressTransfer => toProgressTransfer(liveOf(status), sample),
);

/** Result of a finished receive. */
export const selectReceiveSummary = createSelector(
  receiveFeature.selectStatus,
  (status): TransferSummary =>
    Match.value(status).pipe(
      Match.when({ _tag: 'Done' }, (done) => ({
        fileName: done.file.name,
        fileSize: done.file.size,
        peerBrowser: done.peerIdentity.browser,
        peerOs: done.peerIdentity.os,
        timeTaken: done.elapsedMs / 1000,
        digest: done.digest,
      })),
      Match.orElse(() => EMPTY_SUMMARY),
    ),
);

/** Whether the receive is waiting for the handshake to finish. */
export const selectReceiveConnecting = createSelector(
  receiveFeature.selectStatus,
  (status): boolean => status._tag === 'Connecting',
);

/** Step labels of the receive flow. */
const RECEIVE_STEPS = ['Code', 'Pair', 'Verify', 'Transfer', 'Done'] as const;

/** One-based step shown for each receive phase. */
const RECEIVE_STEP_BY_PHASE = {
  idle: 1,
  connecting: 2,
  confirming: 3,
  transferring: 4,
  verifying: 4,
  done: RECEIVE_STEPS.length + 1,
  failed: 1,
} satisfies Record<ReceivePhase, number>;

/** Labels and position of the receive flow stepper. */
export const selectReceiveStepper = createSelector(
  receiveFeature.selectStatus,
  (status): StepperView => ({
    steps: RECEIVE_STEPS,
    current: RECEIVE_STEP_BY_PHASE[phaseForStatus(status)],
  }),
);
