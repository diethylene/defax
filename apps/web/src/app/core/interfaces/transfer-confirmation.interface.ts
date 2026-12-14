import type { Identity } from '@contract/signal/identity.model';
import type { FileSummary } from './file-summary.interface';

/** What both peers compare before a transfer starts. */
export interface TransferConfirmation {
  /** Verification number, or undefined outside the confirm step. */
  readonly sas: string | undefined;
  /** Identity of the other peer, or undefined outside the confirm step. */
  readonly peerIdentity: Identity | undefined;
  /** Name and size of the file, or undefined outside the confirm step. */
  readonly file: FileSummary | undefined;
  /** File checksum, or undefined until it is known. */
  readonly digest: string | undefined;
}
