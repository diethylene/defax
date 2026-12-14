import type { TransferRoute } from './transfer.interface';

/** Live state of a running transfer, read from a flow's status before sampling. */
export interface LiveTransfer {
  /** Bytes moved so far. */
  readonly transferred: number;
  /** Total bytes in the file. */
  readonly total: number;
  /** Negotiated route, or undefined before it is known. */
  readonly route: TransferRoute | undefined;
  /** Whether the receiver confirmed the file hash. */
  readonly verified: boolean;
  /** Whether the arrived file is being verified. */
  readonly verifying: boolean;
  /** Name of the file being moved, or empty before metadata arrives. */
  readonly fileName: string;
  /** Browser of the peer, or empty before the handshake. */
  readonly peerBrowser: string;
  /** Operating system of the peer, or empty before the handshake. */
  readonly peerOs: string;
}
