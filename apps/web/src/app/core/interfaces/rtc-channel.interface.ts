import type { ControlFrame } from '@contract/channel/control-frame.model';
import type { Observable } from 'rxjs';
import type { TransferRoute } from './transfer.interface';

/** Open data channel handed to the transfer once the peer connection is up. */
export interface RtcChannel {
  /** Sends one buffer, completing once the channel has taken it or has closed. */
  send(data: ArrayBuffer): Observable<void>;
  /** Buffers received from the peer. */
  readonly messages$: Observable<ArrayBuffer>;
  /** Completes once the send buffer is empty or the channel has closed. */
  drain(): Observable<void>;
  /** Closes the channel and its peer connection. */
  close(): void;
  /** Live path the bytes travel; emits the current route and re-emits on change. */
  readonly route$: Observable<TransferRoute>;
  /** Sends one control frame as JSON text. */
  sendControl(frame: ControlFrame): void;
  /** Decoded control frames from the peer, heartbeats excluded. */
  readonly control$: Observable<ControlFrame>;
  /** Emits once when the first frame from the peer arrives, then completes. */
  readonly heard$: Observable<void>;
  /** Emits once and completes when the peer stops answering, the connection fails, or the channel closes unasked. */
  readonly lost$: Observable<void>;
}

/** Holds ICE candidates until the peer has a remote description. */
export interface IceHandle {
  /** Adds every held candidate to the peer. */
  flush: () => void;
  /** Stops listening for candidates. */
  dispose: () => void;
}
