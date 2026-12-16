import { UNSET_VALUE } from '@web/core/constants/unset-value.constant';
import type { TransferMode, TransferRoute } from '@web/core/interfaces/transfer.interface';
import type { TransferReceiptView } from '@web/core/interfaces/transfer-receipt-view.interface';
import type { TransferSummary } from '@web/core/interfaces/transfer-summary.interface';
import { transferRouteLabel } from '@web/core/mappings/transfer-route-label.mapping';
import { peerLabel } from '@web/core/utils/peer-label.util';
import type { KeyValueItem } from '@web/shared/components/redesign/key-value-list/key-value-item.interface';
import { formatByteRate } from '@web/shared/utils/format-byte-rate.util';
import { formatDuration } from '@web/shared/utils/format-duration.util';
import { formatFileSize } from '@web/shared/utils/format-file-size.util';
import * as Option from 'effect/Option';

/** Restart button label for each flow. */
const RESTART_LABEL = {
  send: 'Send Another',
  receive: 'Receive Another',
} as const satisfies Record<TransferMode, TransferReceiptView['restartLabel']>;

/** Peer row label for each flow. */
const PEER_ROW_LABEL = {
  send: 'To',
  receive: 'From',
} as const satisfies Record<TransferMode, string>;

/** Sentences shown under the heading for each flow and route. */
const SENTENCE = {
  send: {
    direct: {
      desktop: (file: string): string =>
        `${file} reached the receiver. It never touched a server, and the session keys are gone.`,
      phone: (file: string): string => `${file} reached the receiver. The session keys are gone.`,
    },
    relay: {
      desktop: (file: string): string =>
        `${file} reached the receiver. It passed through a relay, encrypted end to end, and the session keys are gone.`,
      phone: (file: string): string => `${file} reached the receiver. The session keys are gone.`,
    },
  },
  receive: {
    direct: {
      desktop: (file: string): string =>
        `${file} is in your downloads. It never touched a server, and the session keys are gone.`,
      phone: (file: string): string => `${file} is in your downloads. The session keys are gone.`,
    },
    relay: {
      desktop: (file: string): string =>
        `${file} is in your downloads. It passed through a relay, encrypted end to end, and the session keys are gone.`,
      phone: (file: string): string => `${file} is in your downloads. The session keys are gone.`,
    },
  },
} satisfies Record<
  TransferMode,
  Record<
    TransferRoute,
    { readonly desktop: (file: string) => string; readonly phone: (file: string) => string }
  >
>;

/** Sentence used when a summary carries no route yet. */
const NO_ROUTE_SENTENCE = {
  send: (file: string): string => `${file} reached the receiver. The session keys are gone.`,
  receive: (file: string): string => `${file} is in your downloads. The session keys are gone.`,
} satisfies Record<TransferMode, (file: string) => string>;

/**
 * Reads the desktop and phone sentences for a flow and route.
 * @param mode Role of this peer in the transfer.
 * @param route Route the transfer took, or undefined before it finishes.
 * @param file File name shown at the start of the sentence.
 * @returns Desktop and phone sentences.
 */
const sentenceFor = (
  mode: TransferMode,
  route: TransferRoute | undefined,
  file: string,
): { readonly sentence: string; readonly phoneSentence: string } =>
  Option.match(Option.fromUndefinedOr(route), {
    onSome: (known): { readonly sentence: string; readonly phoneSentence: string } => {
      const copy = SENTENCE[mode][known];
      return { sentence: copy.desktop(file), phoneSentence: copy.phone(file) };
    },
    onNone: (): { readonly sentence: string; readonly phoneSentence: string } => {
      const fallback = NO_ROUTE_SENTENCE[mode](file);
      return { sentence: fallback, phoneSentence: fallback };
    },
  });

/**
 * Formats the peer description from the summary fields.
 * @param summary Result of the finished transfer.
 * @returns Browser and operating system text.
 */
const peerOf = (summary: TransferSummary): string =>
  peerLabel({ browser: summary.peerBrowser, os: summary.peerOs });

/**
 * Formats the duration shown in the receipt rows.
 * @param summary Result of the finished transfer.
 * @returns Duration label, or the unset value when unknown.
 */
const durationOf = (summary: TransferSummary): string =>
  Option.match(Option.fromUndefinedOr(summary.timeTaken), {
    onNone: () => UNSET_VALUE,
    onSome: (seconds): string => formatDuration(seconds * 1000),
  });

/**
 * Formats the average transfer speed.
 * @param summary Result of the finished transfer.
 * @returns Average speed label, or the unset value when unknown.
 */
const speedOf = (summary: TransferSummary): string => {
  const seconds = summary.timeTaken;
  if (seconds === undefined) return UNSET_VALUE;
  if (seconds <= 0) return UNSET_VALUE;
  return formatByteRate(summary.fileSize / seconds);
};

/**
 * Formats the route label shown in the receipt rows.
 * @param route Route the transfer took, or undefined before it finishes.
 * @returns Route label, or the unset value when unknown.
 */
const routeOf = (route: TransferRoute | undefined): string =>
  Option.match(Option.fromUndefinedOr(route), {
    onNone: () => UNSET_VALUE,
    onSome: (known): string => transferRouteLabel[known],
  });

/**
 * Formats the chunk count shown in the receipt rows.
 * @param chunks Number of chunks the file was split into.
 * @returns Chunks label such as `771 / 771`.
 */
const chunksOf = (chunks: number): string => `${chunks} / ${chunks}`;

/**
 * Builds the desktop receipt rows.
 * @param mode Role of this peer in the transfer.
 * @param summary Result of the finished transfer.
 * @returns Label and value rows shown on desktop.
 */
const rowsOf = (mode: TransferMode, summary: TransferSummary): readonly KeyValueItem[] => [
  { label: 'File', value: summary.fileName },
  { label: 'Size', value: formatFileSize(summary.fileSize) },
  { label: PEER_ROW_LABEL[mode], value: peerOf(summary) },
  { label: 'Duration', value: durationOf(summary) },
  { label: 'Average Speed', value: speedOf(summary) },
  { label: 'Route', value: routeOf(summary.route) },
  { label: 'Chunks', value: chunksOf(summary.chunks) },
];

/**
 * Builds the phone receipt rows.
 * @param mode Role of this peer in the transfer.
 * @param summary Result of the finished transfer.
 * @returns Label and value rows shown on phones.
 */
const phoneRowsOf = (mode: TransferMode, summary: TransferSummary): readonly KeyValueItem[] => [
  { label: 'Size', value: formatFileSize(summary.fileSize) },
  { label: PEER_ROW_LABEL[mode], value: peerOf(summary) },
  { label: 'Duration', value: durationOf(summary) },
  { label: 'Route', value: routeOf(summary.route) },
  { label: 'Chunks', value: chunksOf(summary.chunks) },
];

/**
 * Builds the display view of the receipt page for a flow.
 * @param mode Role of this peer in the transfer.
 * @param summary Result of the finished transfer.
 * @returns Display data both complete pages show.
 */
export const toTransferReceiptView = (
  mode: TransferMode,
  summary: TransferSummary,
): TransferReceiptView => ({
  ...sentenceFor(mode, summary.route, summary.fileName),
  restartLabel: RESTART_LABEL[mode],
  rows: rowsOf(mode, summary),
  phoneRows: phoneRowsOf(mode, summary),
  digest: summary.digest,
});
