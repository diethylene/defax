import type { TransferRoute } from './transfer.interface';

/** Progress values shown while a transfer runs. */
export interface ProgressTransfer {
  /** Name of the file being moved. */
  readonly fileName: string;
  /** Browser of the peer. */
  readonly peerBrowser: string;
  /** Operating system of the peer. */
  readonly peerOs: string;
  /** Whole percentage of the file moved, capped below 100 until verified. */
  readonly percent: number;
  /** Bytes moved so far. */
  readonly sent: number;
  /** Total bytes in the file. */
  readonly total: number;
  /** Current throughput in bytes per second. */
  readonly speed: number;
  /** Estimated seconds left, or undefined while the speed is unknown. */
  readonly timeLeft: number | undefined;
  /** Route the transfer takes. */
  readonly route: TransferRoute;
  /** Whether the arrived file is being verified. */
  readonly verifying: boolean;
}
