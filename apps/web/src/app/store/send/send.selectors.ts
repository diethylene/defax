import type { FileMetadata } from '@contract/signal/file-metadata.model';
import type { Identity } from '@contract/signal/identity.model';
import { createSelector, type MemoizedSelector } from '@ngrx/store';
import { UNSET_VALUE } from '@web/core/constants/unset-value.constant';
import type { ChunkMapView } from '@web/core/interfaces/chunk-map-view.interface';
import type { FileSummary } from '@web/core/interfaces/file-summary.interface';
import type { LinkStats } from '@web/core/interfaces/link-stats.interface';
import type { LiveTransfer } from '@web/core/interfaces/live-transfer.interface';
import type { ProgressTransfer } from '@web/core/interfaces/progress-transfer.interface';
import type { SendCodeView } from '@web/core/interfaces/send-code-view.interface';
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
import { formatReceiveCode } from '@web/core/utils/format-receive-code.util';
import { linkStatsRows } from '@web/core/utils/link-stats-rows.util';
import { normalizePassword } from '@web/core/utils/password.util';
import { peerLabel } from '@web/core/utils/peer-label.util';
import { preflightTone } from '@web/core/utils/preflight-tone.util';
import { toProgressTransfer } from '@web/core/utils/progress-transfer.util';
import { sessionStatus } from '@web/core/utils/session-status.util';
import { toTransferReceiptView } from '@web/core/utils/transfer-receipt-view.util';
import { toTransferView } from '@web/core/utils/transfer-view.util';
import { toVerifyView } from '@web/core/utils/verify-view.util';
import type { KeyValueItem } from '@web/shared/components/redesign/key-value-list/key-value-item.interface';
import * as Match from 'effect/Match';
import * as Option from 'effect/Option';
import { environment } from '../../../environments/environment';
import { selectPreflight } from '../connectivity/connectivity.selectors';
import { transferMetricsFeature } from '../transfer-metrics/transfer-metrics.reducer';
import {
  selectLinkStats,
  selectSpeedHistory,
} from '../transfer-metrics/transfer-metrics.selectors';
import { sendFeature } from './send.reducer';
import type { SendPhase } from './send-phase.type';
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

/** Step labels of the send flow. */
const SEND_STEPS = ['File', 'Code', 'Verify', 'Transfer', 'Done'] as const;

/** One-based step shown for each send phase. */
const SEND_STEP_BY_PHASE = {
  idle: 1,
  awaitingPeer: 2,
  sasConfirm: 3,
  transferring: 4,
  verifying: 4,
  done: SEND_STEPS.length + 1,
  failed: 1,
} satisfies Record<SendPhase, number>;

/** Labels and position of the send flow stepper. */
export const selectSendStepper = createSelector(
  selectSendPhase,
  (phase): StepperView => ({ steps: SEND_STEPS, current: SEND_STEP_BY_PHASE[phase] }),
);

/** Copy for every reason a send can stop. */
export const sendErrorCopy = {
  'handshake-failed': {
    message: "Couldn't Connect Securely",
    detail:
      "The secure link to the other device couldn't be set up. Check that you both used the same code, then start over.",
  },
  'hash-failed': {
    message: "Couldn't Read the File",
    detail:
      "Your browser couldn't read the file to check it. Pick the file again, or try another browser.",
  },
  'room-failed': {
    message: "Couldn't Create a Transfer Code",
    detail:
      "The connection service didn't respond. Check your internet connection, then start over.",
  },
  'transfer-failed': {
    message: 'The Transfer Was Interrupted',
    detail:
      'The connection dropped before the file finished. Keep both devices online, then start over.',
  },
  'verification-failed': {
    message: "The File Didn't Arrive Intact",
    detail:
      "The receiver's copy didn't match yours, so it can't be trusted. Start over to send it again.",
  },
  'peer-lost': {
    message: 'The Other Device Disconnected',
    detail:
      'It closed the page or lost its connection before the transfer finished. Start over when both devices are ready.',
  },
  'connection-lost': {
    message: 'This Device Lost Its Connection',
    detail: 'The connection to the server dropped. Check your network, then start over.',
  },
  'room-expired': {
    message: 'The Session Timed Out',
    detail:
      "The connection to the other device wasn't set up in time. Start over to get a new code.",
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

/**
 * Bytes the sender hashed so far.
 * @param status Current send status.
 * @returns Bytes hashed, or zero outside hashing.
 */
const processedOf = (status: SendStatus): number =>
  Match.value(hashOf(status)).pipe(
    Match.tag('Hashing', ({ progress }) => progress),
    Match.orElse(() => 0),
  );

/** Empty code parts shown before the room exists. */
const EMPTY_CODE_PARTS: Pick<SendCodeView, 'code' | 'pin' | 'words'> = {
  code: '',
  pin: '',
  words: [],
};

/**
 * Code, PIN, and words the receiver needs to join the sender.
 * @param status Current send status.
 * @returns The code parts, or empty parts outside the waiting step.
 */
const codePartsOf = (status: SendStatus): Pick<SendCodeView, 'code' | 'pin' | 'words'> =>
  Match.value(status).pipe(
    Match.tag('AwaitingPeer', ({ roomId, password }) =>
      Option.match(Option.fromUndefinedOr(roomId), {
        onNone: () => EMPTY_CODE_PARTS,
        onSome: (roomId) => ({
          code: formatReceiveCode({ roomId, password }),
          pin: roomId,
          words: normalizePassword(password).split('-'),
        }),
      }),
    ),
    Match.orElse(() => EMPTY_CODE_PARTS),
  );

/**
 * Verification number both screens compare.
 * @param status Current send status.
 * @returns The sas, or undefined outside the confirm step.
 */
const sasOf = (status: SendStatus): string | undefined =>
  Match.value(status).pipe(
    Match.tag('SasConfirm', ({ sas }) => sas),
    Match.orElse(() => undefined),
  );

/**
 * Name and size shown on the verification and receipt cards.
 * @param metadata Metadata of the file being sent, or undefined when none is known.
 * @returns The summary, or undefined before metadata arrives.
 */
const fileSummaryOf = (metadata: FileMetadata | undefined): FileSummary | undefined =>
  Option.match(Option.fromUndefinedOr(metadata), {
    onNone: () => undefined,
    onSome: ({ name, size }) => ({ name, size }),
  });

/**
 * Live state of the running send, before the sampling throttle.
 * @param status Current send status.
 * @returns Bytes, route, peer and verification of the transfer.
 */
const liveTransferOf = (status: SendStatus): LiveTransfer => {
  const progress = transferProgressOf(status);
  const peer = peerIdentityOf(status);

  return {
    transferred: progress?.sent ?? 0,
    total: progress?.total ?? 0,
    route: progress?.route,
    verified: status._tag === 'Done',
    verifying: isVerifying(status),
    fileName: metadataOf(status)?.name ?? '',
    peerBrowser: peer?.browser ?? '',
    peerOs: peer?.os ?? '',
  };
};

/** Summary shown before the send finishes. */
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

/**
 * Result of a finished send.
 * @param status Current send status.
 * @returns The summary, empty until the send finishes.
 */
const summaryOf = (status: SendStatus): TransferSummary =>
  Match.value(status).pipe(
    Match.tag('Done', (done) => ({
      fileName: done.metadata.name,
      fileSize: done.metadata.size,
      peerBrowser: done.peerIdentity.browser,
      peerOs: done.peerIdentity.os,
      timeTaken: done.durationMs / 1000,
      digest: hashDigestOf(done),
      route: done.route,
      chunks: Math.ceil(done.metadata.size / environment.transfer.chunkSize),
    })),
    Match.orElse(() => EMPTY_SUMMARY),
  );

/** What the sender sees while waiting for the receiver to enter the code. */
export const selectSendCode = createSelector(
  selectSendStatus,
  (status): SendCodeView => ({
    ...codePartsOf(status),
    metadata: metadataOf(status),
    digest: hashDigestOf(status),
  }),
);

/** What the sender compares before the transfer starts. */
export const selectSendApproval = createSelector(
  selectSendStatus,
  (status): TransferConfirmation => ({
    sas: sasOf(status),
    peerIdentity: peerIdentityOf(status),
    file: fileSummaryOf(metadataOf(status)),
    digest: hashDigestOf(status),
  }),
);

/** Display data the sender's verify screen shows. */
export const selectSendVerifyView = createSelector(
  selectSendApproval,
  (confirmation): VerifyView => toVerifyView('send', confirmation),
);

/** Values the sender's progress view shows. */
export const selectSendProgress = createSelector(
  selectSendStatus,
  transferMetricsFeature.selectSample,
  (status, sample): ProgressTransfer => toProgressTransfer(liveTransferOf(status), sample),
);

/** Chunk map of the send transfer, sized from the selected file before the first sample. */
export const selectSendChunkMap = createSelector(
  selectSendStatus,
  selectSendProgress,
  transferMetricsFeature.selectHistory,
  selectLinkStats,
  (status, progress, history, link): ChunkMapView =>
    chunkMapOf({
      total: progress.total,
      fallbackTotal: metadataOf(status)?.size ?? 0,
      transferred: progress.sent,
      bufferedBytes: link?.bufferedBytes ?? 0,
      chunkBytes: environment.transfer.chunkSize,
      history,
    }),
);

/** Display data the sender's transfer screen shows. */
export const selectSendTransferView = createSelector(
  selectSendProgress,
  selectSpeedHistory,
  selectSendChunkMap,
  (progress, history, chunks): TransferView => toTransferView('send', progress, history, chunks),
);

/** Result of a finished send. */
export const selectSendSummary = createSelector(selectSendStatus, summaryOf);

/** Receipt page display data for the send flow. */
export const selectSendReceiptView: MemoizedSelector<object, TransferReceiptView> = createSelector(
  selectSendSummary,
  (summary): TransferReceiptView => toTransferReceiptView('send', summary),
);

/** Share of the file hashed so far, as a whole percentage. */
export const selectHashPercent = createSelector(selectSendStatus, (status): number => {
  const total = metadataOf(status)?.size ?? 0;
  return total > 0 ? Math.round((processedOf(status) / total) * 100) : 0;
});

/** File name carried by the current status, empty before a file is chosen. */
export const selectSendFileName = createSelector(
  selectSendStatus,
  (status): string => metadataOf(status)?.name ?? '',
);

/** Percent and file name shown while the file hash runs. */
export const selectHashToast = createSelector(
  selectHashPercent,
  selectSendFileName,
  (percent, fileName) => ({ percent, fileName }),
);

/** Label and tone shown in the session card for each send status. */
const SEND_STATE_VIEW = {
  Idle: { value: 'Idle' },
  AwaitingPeer: { value: 'Waiting for Peer', tone: 'warning' },
  SasConfirm: { value: 'Awaiting Receiver', tone: 'warning' },
  Transferring: { value: 'Streaming' },
  Verifying: { value: 'Verifying' },
  Done: { value: 'Closed' },
  Failed: { value: 'Failed', tone: 'destructive' },
} as const satisfies Record<SendStatus['_tag'], Pick<KeyValueItem, 'value' | 'tone'>>;

/** Code uses shown for each send status. */
const SEND_CODE_USES = {
  Idle: UNSET_VALUE,
  AwaitingPeer: '0 of 1',
  SasConfirm: '1 of 1',
  Transferring: '1 of 1',
  Verifying: '1 of 1',
  Done: '1 of 1',
  Failed: UNSET_VALUE,
} satisfies Record<SendStatus['_tag'], string>;

/** Keys row value shown for each send status. */
const SEND_KEYS_VIEW = {
  Idle: { value: UNSET_VALUE },
  AwaitingPeer: { value: UNSET_VALUE },
  SasConfirm: { value: UNSET_VALUE },
  Transferring: { value: UNSET_VALUE },
  Verifying: { value: UNSET_VALUE },
  Done: { value: 'Discarded' },
  Failed: { value: UNSET_VALUE },
} as const satisfies Record<SendStatus['_tag'], Pick<KeyValueItem, 'value'>>;

/** Badge visibility for each send status. */
const SEND_COLUMN_FLAGS = {
  Idle: { live: false, preflight: true },
  AwaitingPeer: { live: true, preflight: false },
  SasConfirm: { live: true, preflight: false },
  Transferring: { live: true, preflight: false },
  Verifying: { live: true, preflight: false },
  Done: { live: false, preflight: false },
  Failed: { live: false, preflight: false },
} satisfies Record<SendStatus['_tag'], { readonly live: boolean; readonly preflight: boolean }>;

/**
 * Reads the peer text for a send status.
 * @param status Current send status.
 * @returns Browser and OS when the peer is known, else `--`.
 */
const peerValue = (status: SendStatus): string =>
  Option.match(Option.fromUndefinedOr(peerIdentityOf(status)), {
    onNone: () => UNSET_VALUE,
    onSome: peerLabel,
  });

/**
 * Reads the route text for a send status.
 * @param status Current send status.
 * @returns Route label once known, else `--`.
 */
const routeValue = (status: SendStatus): string =>
  Option.match(Option.fromUndefinedOr(transferProgressOf(status)), {
    onNone: () => UNSET_VALUE,
    onSome: ({ route }): string => transferRouteLabel[route],
  });

/**
 * Reads link stats while a transfer is moving or verifying.
 * @param status Current send status.
 * @param link Latest link sample, or undefined when none arrived.
 * @returns Link stats for the live transfer phases, else undefined.
 */
const liveLinkOf = (status: SendStatus, link: LinkStats | undefined): LinkStats | undefined =>
  Match.value(status).pipe(
    Match.tag('Transferring', 'Verifying', () => link),
    Match.orElse((): LinkStats | undefined => undefined),
  );

/** Rows and flags the send side column shows. */
export const selectSendSessionColumn: MemoizedSelector<object, SessionColumnView> = createSelector(
  selectSendStatus,
  selectLinkStats,
  selectPreflight,
  (status, link, preflight): SessionColumnView => {
    const liveLink = liveLinkOf(status, link);
    const flags = SEND_COLUMN_FLAGS[status._tag];
    const stateRow: KeyValueItem = { label: 'State', ...SEND_STATE_VIEW[status._tag] };
    const idleTone = { true: preflightTone(preflight), false: undefined }[`${flags.preflight}`];
    const statusView = sessionStatus(stateRow, flags.live, idleTone);
    return {
      rows: [
        stateRow,
        { label: 'Role', value: 'Sender' },
        { label: 'Code Uses', value: SEND_CODE_USES[status._tag] },
        { label: 'Peer', value: peerValue(status) },
        { label: 'Route', value: routeValue(status) },
        { label: 'Keys', ...SEND_KEYS_VIEW[status._tag] },
        ...linkStatsRows(liveLink),
      ],
      ...flags,
      status: statusView,
    };
  },
);
