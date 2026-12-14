import type { ControlFrame } from '@contract/channel/control-frame.model';
import { EMPTY, map, merge, NEVER, type Observable, of, Subject, shareReplay, take } from 'rxjs';
import type { RtcChannel } from '../interfaces/rtc-channel.interface';

/** Data channel a transfer drives, with the peer's side exposed to the spec. */
export class FakeRtcChannel implements RtcChannel {
  /** Chunks the transferred side sent, in order. */
  readonly sent: ArrayBuffer[] = [];
  /** Control frames the transferred side sent, in order. */
  readonly controls: ControlFrame[] = [];
  /** Chunks the peer delivers. */
  readonly messages$ = new Subject<ArrayBuffer>();
  /** Control frames the peer delivers. */
  readonly control$ = new Subject<ControlFrame>();
  /** The peer's first frame of either kind, heard once. */
  readonly heard$ = merge(this.messages$, this.control$).pipe(
    take(1),
    map(() => undefined),
    shareReplay({ bufferSize: 1, refCount: false }),
  );
  /** Loss the peer or the network reports. */
  readonly lost$ = new Subject<void>();
  /** Route the bytes travel; silent here, so it never resubscribes the shared stream. */
  readonly route$ = NEVER;
  /** Whether either side has closed the channel. */
  private closed = false;

  /**
   * Takes one buffer, or drops it once the channel is closed.
   * @param data Chunk to send.
   * @returns Observable completing once the chunk is taken.
   */
  send(data: ArrayBuffer): Observable<void> {
    if (this.closed) return EMPTY;
    this.sent.push(data);
    return of(undefined);
  }

  /**
   * Completes once the send buffer is empty.
   * @returns Observable completing straight away.
   */
  drain(): Observable<void> {
    return of(undefined);
  }

  /** Closes the channel from this side. */
  close(): void {
    this.closed = true;
  }

  /**
   * Sends one control frame as JSON text.
   * @param frame Control frame to send.
   */
  sendControl(frame: ControlFrame): void {
    this.controls.push(frame);
  }

  /**
   * Tells whether either side has closed the channel.
   * @returns True once the channel is closed.
   */
  isClosed(): boolean {
    return this.closed;
  }

  /** Reports the loss once, the way the real handle does, keeping the channel open. */
  lose(): void {
    this.lost$.next();
    this.lost$.complete();
  }

  /** Closes the channel from the peer's side, then reports the loss once. */
  drop(): void {
    this.closed = true;
    this.lose();
  }
}
