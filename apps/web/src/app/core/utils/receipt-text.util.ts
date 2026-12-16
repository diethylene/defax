import { UNSET_VALUE } from '@web/core/constants/unset-value.constant';
import type { TransferReceiptView } from '@web/core/interfaces/transfer-receipt-view.interface';

/** Formatter for the receipt date and time. */
const DATE_TIME_FORMAT = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

/**
 * Reads one formatted date part.
 * @param parts Formatted parts of the date and time.
 * @param type Part type to read.
 * @returns Part value, or an empty string when absent.
 */
const partOf = (
  parts: readonly Intl.DateTimeFormatPart[],
  type: Intl.DateTimeFormatPartTypes,
): string => parts.find((part) => part.type === type)?.value ?? '';

/**
 * Formats a date and time with ASCII separators only.
 * @param finishedAt Local time the complete page opened.
 * @returns Date and time such as `Dec 14, 2026, 01:10:55`.
 */
const dateTimeOf = (finishedAt: Date): string => {
  const parts = DATE_TIME_FORMAT.formatToParts(finishedAt);
  return `${partOf(parts, 'month')} ${partOf(parts, 'day')}, ${partOf(parts, 'year')}, ${partOf(parts, 'hour')}:${partOf(parts, 'minute')}:${partOf(parts, 'second')}`;
};

/**
 * Builds the fingerprint line of the plain-text receipt.
 * @param digest Full file fingerprint, or undefined when unknown.
 * @returns Fingerprint line carrying the digest.
 */
const fingerprintLineOf = (digest: string | undefined): string =>
  `File Fingerprint (SHA-256): ${digest ?? UNSET_VALUE}`;

/**
 * Builds the plain-text receipt written by the copy buttons.
 * @param view Display data of the receipt page.
 * @param finishedAt Local time the complete page opened.
 * @returns Newline-joined ASCII receipt text.
 */
export const receiptText = (view: TransferReceiptView, finishedAt: Date): string =>
  [
    'DeFax Receipt',
    dateTimeOf(finishedAt),
    ...view.rows.map((row) => `${row.label}: ${row.value}`),
    fingerprintLineOf(view.digest),
  ].join('\n');
