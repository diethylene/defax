import { UNSET_VALUE } from '@web/core/constants/unset-value.constant';
import type { LinkStats } from '@web/core/interfaces/link-stats.interface';
import type { KeyValueItem } from '@web/shared/components/redesign/key-value-list/key-value-item.interface';
import { formatFileSize } from '@web/shared/utils/format-file-size.util';
import * as Option from 'effect/Option';

/**
 * Formats the round-trip time of a link sample.
 * @param link Link sample for the live transfer, or undefined.
 * @returns Round-trip time in milliseconds, else `--`.
 */
const rttValue = (link: LinkStats | undefined): string =>
  Option.match(Option.fromUndefinedOr(link), {
    onNone: () => UNSET_VALUE,
    onSome: ({ rttMs }): string =>
      Option.match(Option.fromUndefinedOr(rttMs), {
        onNone: () => UNSET_VALUE,
        onSome: (ms): string => `${Math.round(ms)} ms`,
      }),
  });

/**
 * Formats the buffered bytes of a link sample.
 * @param link Link sample for the live transfer, or undefined.
 * @returns Formatted buffer size, else `--`.
 */
const bufferedValue = (link: LinkStats | undefined): string =>
  Option.match(Option.fromUndefinedOr(link), {
    onNone: () => UNSET_VALUE,
    onSome: ({ bufferedBytes }): string => formatFileSize(bufferedBytes),
  });

/** Buffered row builders keyed by whether the flow reports a send buffer. */
const BUFFERED_ROWS = {
  true: (link: LinkStats | undefined): readonly KeyValueItem[] => [
    { label: 'Buffered', value: bufferedValue(link) },
  ],
  false: (_link: LinkStats | undefined): readonly KeyValueItem[] => [],
} satisfies Record<`${boolean}`, (link: LinkStats | undefined) => readonly KeyValueItem[]>;

/**
 * Builds the RTT and optional Buffered session rows for a live link sample.
 * @param link Link sample for the live transfer, or undefined.
 * @param options Whether the flow reports a send buffer, defaults to true.
 * @returns RTT and optional Buffered rows, each unset when there is no sample.
 */
export const linkStatsRows = (
  link: LinkStats | undefined,
  options: { readonly buffered: boolean } = { buffered: true },
): readonly KeyValueItem[] => [
  { label: 'RTT', value: rttValue(link) },
  ...BUFFERED_ROWS[`${options.buffered}`](link),
];
