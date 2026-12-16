import type { KeyValueItem } from '@web/shared/components/redesign/key-value-list/key-value-item.interface';

/** Display data of the receipt page. */
export interface TransferReceiptView {
  /** Desktop sentence under the heading. */
  readonly sentence: string;
  /** Shorter phone sentence under the heading. */
  readonly phoneSentence: string;
  /** Label of the restart button. */
  readonly restartLabel: 'Send Another' | 'Receive Another';
  /** Desktop receipt rows. */
  readonly rows: readonly KeyValueItem[];
  /** Phone receipt rows. */
  readonly phoneRows: readonly KeyValueItem[];
  /** Full file fingerprint, or undefined when unknown. */
  readonly digest: string | undefined;
}
