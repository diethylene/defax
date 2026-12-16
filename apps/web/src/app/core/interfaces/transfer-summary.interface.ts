import type { TransferRoute } from '@web/core/interfaces/transfer.interface';

/** Result of a finished transfer. */
export interface TransferSummary {
  /** Name of the file, or empty before the transfer finishes. */
  readonly fileName: string;
  /** Size of the file in bytes, or 0 before the transfer finishes. */
  readonly fileSize: number;
  /** Browser of the other peer, or empty before the transfer finishes. */
  readonly peerBrowser: string;
  /** Operating system of the other peer, or empty before the transfer finishes. */
  readonly peerOs: string;
  /** Seconds the transfer took, or undefined while it is unfinished. */
  readonly timeTaken: number | undefined;
  /** File checksum, or undefined when none is known. */
  readonly digest: string | undefined;
  /** Transfer route, or undefined before the transfer finishes. */
  readonly route: TransferRoute | undefined;
  /** Number of chunks the file was split into, or 0 before the transfer finishes. */
  readonly chunks: number;
}
