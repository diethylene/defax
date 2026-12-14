import type { FileMetadata } from '@contract/signal/file-metadata.model';

/** What the sender sees while waiting for the receiver to enter the code. */
export interface SendCodeView {
  /** Code the receiver types, or empty outside the waiting step. */
  readonly code: string;
  /** Metadata of the file being sent, or undefined outside the waiting step. */
  readonly metadata: FileMetadata | undefined;
  /** File checksum, or undefined until hashing completes. */
  readonly digest: string | undefined;
}
