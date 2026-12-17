import type { FileMetadata } from '@contract/signal/file-metadata.model';
import { createSelector, type MemoizedSelector } from '@ngrx/store';
import { UNSET_VALUE } from '@web/core/constants/unset-value.constant';
import type { ChunkMapView } from '@web/core/interfaces/chunk-map-view.interface';
import type { FileSummary } from '@web/core/interfaces/file-summary.interface';
import type { LinkStats } from '@web/core/interfaces/link-stats.interface';
import type { LiveTransfer } from '@web/core/interfaces/live-transfer.interface';
import type { ProgressTransfer } from '@web/core/interfaces/progress-transfer.interface';
import type { SessionColumnView } from '@web/core/interfaces/session-column-view.interface';
import type { StepperView } from '@web/core/interfaces/stepper-view.interface';
import type { TransferRoute } from '@web/core/interfaces/transfer.interface';
import type { TransferConfirmation } from '@web/core/interfaces/transfer-confirmation.interface';
import type { TransferErrorCopy } from '@web/core/interfaces/transfer-error-copy.interface';
import type { TransferReceiptView } from '@web/core/interfaces/transfer-receipt-view.interface';
import type { TransferSummary } from '@web/core/interfaces/transfer-summary.interface';
import type { TransferView } from '@web/core/interfaces/transfer-view.interface';
import type { VerifyView } from '@web/core/interfaces/verify-view.interface';
import { transferRouteLabel } from '@web/core/mappings/transfer-route-label.mapping';
import { chunkMapOf } from '@web/core/utils/chunk-map.util';
import { linkStatsRows } from '@web/core/utils/link-stats-rows.util';
import { peerLabel } from '@web/core/utils/peer-label.util';
import { preflightTone } from '@web/core/utils/preflight-tone.util';
import { toProgressTransfer } from '@web/core/utils/progress-transfer.util';
import { sessionStatus } from '@web/core/utils/session-status.util';
import { toTransferReceiptView } from '@web/core/utils/transfer-receipt-view.util';
import { toTransferView } from '@web/core/utils/transfer-view.util';
import { toVerifyView } from '@web/core/utils/verify-view.util';
import type { KeyValueItem } from '@web/shared/components/redesign/key-value-list/key-value-item.interface';
import { selectPreflight } from '@web/store/connectivity/connectivity.selectors';
import { transferMetricsFeature } from '@web/store/transfer-metrics/transfer-metrics.reducer';
import {
  selectLinkStats,
  selectSpeedHistory,
} from '@web/store/transfer-metrics/transfer-metrics.selectors';
import { pipe } from 'effect/Function';
import * as Match from 'effect/Match';
import * as Option from 'effect/Option';
import { environment } from '../../../environments/environment';
import type { CodeFieldValidity } from './code-entry.type';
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
  route: undefined,
  chunks: 0,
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
 * Shows the announced file size while the transfer total is still zero.
 * @param total Total bytes reported by the transfer.
 * @param announced Announced file size in bytes.
 * @returns Reported total when set, else the announced size.
 */
const totalOrAnnounced = (total: number, announced: number): number =>
  ({ true: announced, false: total })[`${total === 0}`];

/**
 * Falls back to the announced file size while the displayed total is still zero.
 * @param announced Announced file size in bytes.
 * @returns Modifier that fills in a zero total.
 */
const withAnnouncedTotal =
  (announced: number) =>
  (progress: ProgressTransfer): ProgressTransfer => ({
    ...progress,
    total: totalOrAnnounced(progress.total, announced),
  });

/**
 * Reads the announced file size a status carries.
 * @param status Current receive status.
 * @returns Announced file size in bytes, or zero outside a running transfer.
 */
const announcedSizeOf = (status: ReceiveStatus): number =>
  pipe(
    Option.fromUndefinedOr(activeOf(status)),
    Option.map((active) => active.file.size),
    Option.getOrElse(() => 0),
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

/** Display data the receiver's verify screen shows. */
export const selectReceiveVerifyView = createSelector(
  selectReceiveConfirmation,
  (confirmation): VerifyView => toVerifyView('receive', confirmation),
);

/** Values the progress view shows while a receive runs. */
export const selectReceiveProgress = createSelector(
  receiveFeature.selectStatus,
  transferMetricsFeature.selectSample,
  (status, sample): ProgressTransfer =>
    pipe(toProgressTransfer(liveOf(status), sample), withAnnouncedTotal(announcedSizeOf(status))),
);

/** Chunk map of the receive transfer, sized from the announced file before the first sample. */
export const selectReceiveChunkMap = createSelector(
  receiveFeature.selectStatus,
  selectReceiveProgress,
  transferMetricsFeature.selectHistory,
  selectLinkStats,
  (status, progress, history, link): ChunkMapView =>
    chunkMapOf({
      total: progress.total,
      fallbackTotal: announcedSizeOf(status),
      transferred: progress.sent,
      bufferedBytes: link?.bufferedBytes ?? 0,
      chunkBytes: environment.transfer.chunkSize,
      history,
    }),
);

/** Display data the receiver's transfer screen shows. */
export const selectReceiveTransferView = createSelector(
  selectReceiveProgress,
  selectSpeedHistory,
  selectReceiveChunkMap,
  (progress, history, chunks): TransferView => toTransferView('receive', progress, history, chunks),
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
        route: done.route,
        chunks: Math.ceil(done.file.size / environment.transfer.chunkSize),
      })),
      Match.orElse(() => EMPTY_SUMMARY),
    ),
);

/** Receipt page display data for the receive flow. */
export const selectReceiveReceiptView: MemoizedSelector<object, TransferReceiptView> =
  createSelector(
    selectReceiveSummary,
    (summary): TransferReceiptView => toTransferReceiptView('receive', summary),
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

/** Label and tone shown in the session card for each receive status. */
const RECEIVE_STATE_VIEW = {
  Idle: { value: 'Entering Code' },
  Connecting: { value: 'Pairing' },
  Confirming: { value: 'Awaiting You', tone: 'warning' },
  Transferring: { value: 'Streaming' },
  Verifying: { value: 'Verifying' },
  Done: { value: 'Closed' },
  Failed: { value: 'Failed', tone: 'destructive' },
} as const satisfies Record<ReceiveStatus['_tag'], Pick<KeyValueItem, 'value' | 'tone'>>;

/** Value and decoration shown for each code field validity. */
const CODE_FIELD_VIEW = {
  empty: { value: UNSET_VALUE },
  valid: { value: 'Valid', check: true },
  incomplete: { value: 'Incomplete', tone: 'warning' },
  invalid: { value: 'Invalid', tone: 'destructive' },
} as const satisfies Record<CodeFieldValidity, Pick<KeyValueItem, 'value' | 'tone' | 'check'>>;

/** Pairing value and decoration shown for each receive status. */
const RECEIVE_PAIRING_VIEW = {
  Idle: { value: UNSET_VALUE },
  Connecting: { value: 'In Progress', tone: 'warning' },
  Confirming: { value: 'Verified', check: true },
  Transferring: { value: 'Verified', check: true },
  Verifying: { value: 'Verified', check: true },
  Done: { value: 'Verified', check: true },
  Failed: { value: UNSET_VALUE },
} as const satisfies Record<ReceiveStatus['_tag'], Pick<KeyValueItem, 'value' | 'tone' | 'check'>>;

/** Keys row value shown for each receive status. */
const RECEIVE_KEYS_VIEW = {
  Idle: { value: UNSET_VALUE },
  Connecting: { value: UNSET_VALUE },
  Confirming: { value: UNSET_VALUE },
  Transferring: { value: UNSET_VALUE },
  Verifying: { value: UNSET_VALUE },
  Done: { value: 'Discarded' },
  Failed: { value: UNSET_VALUE },
} as const satisfies Record<ReceiveStatus['_tag'], Pick<KeyValueItem, 'value'>>;

/** Badge visibility for each receive status. */
const RECEIVE_COLUMN_FLAGS = {
  Idle: { live: false, preflight: true },
  Connecting: { live: true, preflight: false },
  Confirming: { live: true, preflight: false },
  Transferring: { live: true, preflight: false },
  Verifying: { live: true, preflight: false },
  Done: { live: false, preflight: false },
  Failed: { live: false, preflight: false },
} satisfies Record<ReceiveStatus['_tag'], { readonly live: boolean; readonly preflight: boolean }>;

/**
 * Reads the peer text for a receive status.
 * @param status Current receive status.
 * @returns Browser and OS when the peer is known, else `--`.
 */
const peerValue = (status: ReceiveStatus): string =>
  Match.value(status).pipe(
    Match.tag('Confirming', 'Transferring', 'Verifying', 'Done', ({ peerIdentity }): string =>
      peerLabel(peerIdentity),
    ),
    Match.orElse(() => UNSET_VALUE),
  );

/**
 * Reads the route carried by a receive status.
 * @param status Current receive status.
 * @returns Route while a transfer runs, verifies, or finishes, else undefined.
 */
const routeOf = (status: ReceiveStatus): TransferRoute | undefined =>
  Match.value(status).pipe(
    Match.tag(
      'Transferring',
      'Verifying',
      ({ progress }): TransferRoute | undefined => progress.route,
    ),
    Match.tag('Done', ({ route }): TransferRoute | undefined => route),
    Match.orElse((): TransferRoute | undefined => undefined),
  );

/**
 * Reads the route text for a receive status.
 * @param status Current receive status.
 * @returns Route label once known, else `--`.
 */
const routeValue = (status: ReceiveStatus): string =>
  Option.match(Option.fromUndefinedOr(routeOf(status)), {
    onNone: () => UNSET_VALUE,
    onSome: (route): string => transferRouteLabel[route],
  });

/**
 * Reads link stats while a receive is moving or verifying.
 * @param status Current receive status.
 * @param link Latest link sample, or undefined when none arrived.
 * @returns Link stats for the live receive phases, else undefined.
 */
const liveLinkOf = (status: ReceiveStatus, link: LinkStats | undefined): LinkStats | undefined =>
  Match.value(status).pipe(
    Match.tag('Transferring', 'Verifying', () => link),
    Match.orElse((): LinkStats | undefined => undefined),
  );

/** Rows and flags the receive side column shows. */
export const selectReceiveSessionColumn: MemoizedSelector<object, SessionColumnView> =
  createSelector(
    receiveFeature.selectStatus,
    receiveFeature.selectCodeEntry,
    selectLinkStats,
    selectPreflight,
    (status, codeEntry, link, preflight): SessionColumnView => {
      const liveLink = liveLinkOf(status, link);
      const flags = RECEIVE_COLUMN_FLAGS[status._tag];
      const stateRow: KeyValueItem = { label: 'State', ...RECEIVE_STATE_VIEW[status._tag] };
      const idleTone = { true: preflightTone(preflight), false: undefined }[`${flags.preflight}`];
      const statusView = sessionStatus(stateRow, flags.live, idleTone);
      return {
        rows: [
          stateRow,
          { label: 'Role', value: 'Receiver' },
          { label: 'PIN', ...CODE_FIELD_VIEW[codeEntry.pin] },
          { label: 'Word 1', ...CODE_FIELD_VIEW[codeEntry.word1] },
          { label: 'Word 2', ...CODE_FIELD_VIEW[codeEntry.word2] },
          { label: 'Peer', value: peerValue(status) },
          { label: 'Pairing', ...RECEIVE_PAIRING_VIEW[status._tag] },
          { label: 'Route', value: routeValue(status) },
          { label: 'Keys', ...RECEIVE_KEYS_VIEW[status._tag] },
          ...linkStatsRows(liveLink, { buffered: false }),
        ],
        ...flags,
        status: statusView,
      };
    },
  );
