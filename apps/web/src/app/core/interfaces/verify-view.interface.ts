import type { KeyValueItem } from '@web/shared/components/redesign/key-value-list/key-value-item.interface';

/** Display data both verify pages show. */
export interface VerifyView {
  /** Verification number digits, or empty outside the verify step. */
  readonly sas: string;
  /** Accessible label of the verification number with its spaced digits. */
  readonly sasLabel: string;
  /** Heading of the details card. */
  readonly detailsTitle: 'What You Will Receive' | 'What You Are Sending';
  /** Label and value rows shown on desktop. */
  readonly rows: readonly KeyValueItem[];
  /** Label and value rows shown on phones. */
  readonly phoneRows: readonly KeyValueItem[];
  /** Full file digest for the hash block, or undefined until it is known. */
  readonly digest: string | undefined;
}
