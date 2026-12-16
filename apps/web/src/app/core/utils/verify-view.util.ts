import { UNSET_VALUE } from '@web/core/constants/unset-value.constant';
import type { FileSummary } from '@web/core/interfaces/file-summary.interface';
import type { TransferMode } from '@web/core/interfaces/transfer.interface';
import type { TransferConfirmation } from '@web/core/interfaces/transfer-confirmation.interface';
import type { VerifyView } from '@web/core/interfaces/verify-view.interface';
import { extensionOf } from '@web/core/utils/file-metadata.util';
import { peerLabel } from '@web/core/utils/peer-label.util';
import type { KeyValueItem } from '@web/shared/components/redesign/key-value-list/key-value-item.interface';
import { chunk } from '@web/shared/utils/chunk.util';
import { formatFileSize } from '@web/shared/utils/format-file-size.util';
import { shortFingerprint } from '@web/shared/utils/short-fingerprint.util';
import * as Option from 'effect/Option';

/** Details card title shown for each flow. */
const DETAILS_TITLE = {
  receive: 'What You Will Receive',
  send: 'What You Are Sending',
} as const satisfies Record<TransferMode, VerifyView['detailsTitle']>;

/** Peer row label shown for each flow. */
const PEER_ROW_LABEL = {
  receive: 'Sender',
  send: 'Receiver',
} as const satisfies Record<TransferMode, string>;

/**
 * Builds a modifier that maps an optional value to text, or the unset value when absent.
 * @param onSome Maps a present value to text.
 * @returns Modifier from an optional value to text.
 */
const valueOrUnset =
  <T>(onSome: (value: T) => string) =>
  (value: T | undefined): string =>
    Option.match(Option.fromUndefinedOr(value), {
      onNone: (): string => UNSET_VALUE,
      onSome,
    });

/**
 * Treats an empty text as absent.
 * @param value Text to inspect.
 * @returns The text, or undefined when it is empty.
 */
const nonEmpty = (value: string): string | undefined => (value === '' ? undefined : value);

/**
 * Reads the peer text shown in the details card.
 * @param identity Peer identity, or undefined outside the verify step.
 * @returns Browser and operating system text, or the unset value.
 */
const peerValueOf = valueOrUnset(peerLabel);

/**
 * Reads the file name shown in the details card.
 * @param file File summary, or undefined outside the verify step.
 * @returns File name, or the unset value.
 */
const fileNameOf = valueOrUnset(({ name }: FileSummary): string => name);

/**
 * Reads the upper-cased type shown in the details card.
 * @param name File name.
 * @returns Upper-cased extension, or the unset value when the name has none.
 */
const typeOfName = (name: string): string =>
  valueOrUnset((extension: string): string => extension.toUpperCase())(nonEmpty(extensionOf(name)));

/**
 * Reads the file type shown in the details card.
 * @param file File summary, or undefined outside the verify step.
 * @returns Upper-cased extension, or the unset value.
 */
const typeOf = valueOrUnset(({ name }: FileSummary): string => typeOfName(name));

/**
 * Reads the formatted file size shown in the details card.
 * @param file File summary, or undefined outside the verify step.
 * @returns Formatted size, or the unset value.
 */
const sizeOf = valueOrUnset(({ size }: FileSummary): string => formatFileSize(size));

/**
 * Reads the size and type joined into the phone details row.
 * @param file File summary, or undefined outside the verify step.
 * @returns Combined size and type text, or the unset value.
 */
const phoneSizeOf = valueOrUnset(
  ({ name, size }: FileSummary): string => `${formatFileSize(size)}, ${typeOfName(name)}`,
);

/**
 * Reads the short fingerprint shown in the phone details row.
 * @param digest Full file digest, or undefined until it is known.
 * @returns Short fingerprint, or the unset value.
 */
const fingerprintOf = (digest: string | undefined): string =>
  valueOrUnset(shortFingerprint)(nonEmpty(digest ?? ''));

/**
 * Formats the accessible label of the verification number.
 * @param sas Verification number digits, empty outside the verify step.
 * @returns Label with the digits grouped in threes.
 */
const sasLabelOf = (sas: string): string => `Verification number ${chunk(sas, 3).join(' ')}`.trim();

/**
 * Builds the desktop detail rows for a flow.
 * @param mode Role of this peer in the transfer.
 * @param confirmation Confirmation values of the verify step.
 * @returns Label and value rows shown on desktop.
 */
const rowsOf = (
  mode: TransferMode,
  confirmation: TransferConfirmation,
): readonly KeyValueItem[] => [
  { label: PEER_ROW_LABEL[mode], value: peerValueOf(confirmation.peerIdentity) },
  { label: 'File', value: fileNameOf(confirmation.file) },
  { label: 'Size', value: sizeOf(confirmation.file) },
  { label: 'Type', value: typeOf(confirmation.file) },
];

/**
 * Builds the compact phone detail rows for a flow.
 * @param mode Role of this peer in the transfer.
 * @param confirmation Confirmation values of the verify step.
 * @returns Label and value rows shown on phones.
 */
const phoneRowsOf = (
  mode: TransferMode,
  confirmation: TransferConfirmation,
): readonly KeyValueItem[] => [
  { label: PEER_ROW_LABEL[mode], value: peerValueOf(confirmation.peerIdentity) },
  { label: 'File', value: fileNameOf(confirmation.file) },
  { label: 'Size', value: phoneSizeOf(confirmation.file) },
  { label: 'Fingerprint', value: fingerprintOf(confirmation.digest) },
];

/**
 * Builds the display view of the verify step for a flow.
 * @param mode Role of this peer in the transfer.
 * @param confirmation Confirmation values of the verify step.
 * @returns Display data both verify pages show.
 */
export const toVerifyView = (
  mode: TransferMode,
  confirmation: TransferConfirmation,
): VerifyView => {
  const sas = confirmation.sas ?? '';
  return {
    sas,
    sasLabel: sasLabelOf(sas),
    detailsTitle: DETAILS_TITLE[mode],
    rows: rowsOf(mode, confirmation),
    phoneRows: phoneRowsOf(mode, confirmation),
    digest: confirmation.digest,
  };
};
