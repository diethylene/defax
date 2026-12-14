import { Injectable } from '@angular/core';
import { CHANNEL_HEARTBEAT } from '@contract/channel/channel-heartbeat.constant';
import { ControlFrame } from '@contract/channel/control-frame.model';
import * as Option from 'effect/Option';
import {
  catchError,
  distinctUntilChanged,
  EMPTY,
  filter,
  from,
  fromEvent,
  interval,
  map,
  merge,
  Observable,
  of,
  ReplaySubject,
  Subject,
  share,
  shareReplay,
  switchMap,
  take,
  takeUntil,
} from 'rxjs';
import { environment } from '../../../environments/environment';
import { decodeJson } from '../../shared/utils/decode-json.util';
import { idleAfter } from '../../shared/utils/idle-after.util';
import type { RtcChannel } from '../interfaces/rtc-channel.interface';
import type { TransferRoute } from '../interfaces/transfer.interface';
import type { DataChannelSource } from '../types/data-channel-source.type';
import type { PeerConnectionSource } from '../types/peer-connection-source.type';
import { routeFromStats } from '../utils/route-from-stats.util';

/** A control frame carrying the receiver's verdict. */
type VerdictFrame = Extract<ControlFrame, { type: 'verify-result' }>;

/** Decodes one control frame from a string frame, ignoring undecodable text. */
const decodeControlFrame = Option.liftThrowable((json: string) => decodeJson(ControlFrame, json));

/**
 * Tells whether a data-channel frame carries text.
 * @param data Frame content as the channel delivered it.
 * @returns True for a control frame candidate.
 */
const isTextFrame = (data: unknown): data is string => typeof data === 'string';

/**
 * Tells whether a data-channel frame carries bytes.
 * @param data Frame content as the channel delivered it.
 * @returns True for a chunk.
 */
const isBinaryFrame = (data: unknown): data is ArrayBuffer => data instanceof ArrayBuffer;

/**
 * Tells whether a decoded control frame carries the receiver's verdict.
 * @param frame Decoded control frame, if the text was one.
 * @returns True for a verdict frame.
 */
const isVerdict = (frame: ControlFrame | undefined): frame is VerdictFrame =>
  frame?.type === 'verify-result';

/** Owns the framing, liveness, and send path of one open data channel. */
@Injectable({ providedIn: 'root' })
export class DataChannelService {
  /**
   * Wraps an open data channel as the handle the transfer drives.
   * @param channel Open data channel.
   * @param peer Peer connection owning the channel.
   * @returns The channel handle.
   */
  wrap(channel: DataChannelSource, peer: PeerConnectionSource): RtcChannel {
    /** Our own close, which must never count as the peer going away. */
    const closing = new Subject<void>();
    channel.binaryType = 'arraybuffer';
    channel.bufferedAmountLowThreshold = environment.transfer.bufferLow;

    /**
     * Every inbound frame, shared from the moment the handle exists so frames
     * that arrive before the transfer attaches are replayed to it.
     */
    const inbound$ = fromEvent<MessageEvent>(channel, 'message').pipe(
      takeUntil(closing),
      share({ connector: () => new ReplaySubject<MessageEvent>(), resetOnRefCountZero: false }),
    );

    /** Emits once when the peer stops answering, the connection fails, or the channel closes unasked. */
    const loss$ = merge(
      inbound$.pipe(idleAfter(CHANNEL_HEARTBEAT.idleMs)),
      fromEvent(channel, 'close'),
      fromEvent(peer, 'connectionstatechange').pipe(
        filter(() => peer.connectionState === 'failed'),
      ),
    ).pipe(
      takeUntil(closing),
      take(1),
      map(() => undefined),
    );

    /** Heartbeat proving this side is still there, until the handle closes or loses the peer. */
    const heartbeat$ = interval(CHANNEL_HEARTBEAT.pingMs).pipe(
      map(() => this.sendControl(channel, { type: 'ping' })),
      takeUntil(merge(loss$, closing)),
    );

    // Reading the channel and pinging the peer both start here: the transfer
    // attaches later, and `closing` or a loss ends the two.
    merge(inbound$, heartbeat$).subscribe();

    return {
      send: (data) => this.sendData(channel, data),
      messages$: inbound$.pipe(
        // Binary frames are file chunks; text frames never reach the transfer.
        map((event): unknown => event.data),
        filter(isBinaryFrame),
      ),
      drain: () => this.drain(channel),
      close: () => {
        closing.next();
        closing.complete();
        channel.close();
        peer.close();
      },
      route$: this.routeStream(peer),
      sendControl: (frame) => this.sendControl(channel, frame),
      control$: inbound$.pipe(
        // Text frames decode here, at the boundary; anything else is dropped.
        map((event): unknown => event.data),
        filter(isTextFrame),
        map((json) => Option.getOrUndefined(decodeControlFrame(json))),
        filter(isVerdict),
      ),
      heard$: inbound$.pipe(
        take(1),
        map(() => undefined),
      ),
      lost$: loss$.pipe(shareReplay({ bufferSize: 1, refCount: false })),
    };
  }

  /**
   * Builds the live route stream for a peer connection, reading the settled ICE
   * pair once connected and again whenever the connection state changes.
   * @param peer Peer connection whose stats decide the route.
   * @returns Hot route stream emitting the current route and re-emitting on change.
   */
  private routeStream(peer: PeerConnectionSource): Observable<TransferRoute> {
    const read = (): Observable<TransferRoute> =>
      from(peer.getStats()).pipe(
        map((report) => routeFromStats(Array.from(report.values()))),
        catchError(() => EMPTY),
      );
    const connected$: Observable<unknown> =
      peer.connectionState === 'connected'
        ? of(undefined)
        : fromEvent(peer, 'connectionstatechange').pipe(
            filter(() => peer.connectionState === 'connected'),
            take(1),
          );
    return merge(
      connected$.pipe(switchMap(() => read())),
      fromEvent(peer, 'connectionstatechange').pipe(switchMap(() => read())),
      fromEvent(peer, 'iceconnectionstatechange').pipe(switchMap(() => read())),
    ).pipe(distinctUntilChanged(), shareReplay({ bufferSize: 1, refCount: false }));
  }

  /**
   * Sends one control frame as JSON text.
   * @param channel Open data channel.
   * @param frame Frame to send.
   */
  private sendControl(channel: DataChannelSource, frame: ControlFrame): void {
    if (channel.readyState !== 'open') return;
    channel.send(JSON.stringify(frame));
  }

  /**
   * Sends one buffer, completing when the channel takes it or closes underfoot.
   * @param channel Open data channel.
   * @param data Bytes to send.
   * @returns Observable completing when the send buffer stays low.
   */
  private sendData(channel: DataChannelSource, data: ArrayBuffer): Observable<void> {
    return new Observable<void>((subscriber) => {
      if (channel.readyState !== 'open') {
        subscriber.complete();
        return;
      }
      /** Stops listening for the buffer to drain. */
      const cleanup = (): void => {
        channel.removeEventListener('bufferedamountlow', onLow);
        channel.removeEventListener('close', onClose);
      };
      /** Completes once the channel has taken the buffer. */
      const onLow = (): void => {
        cleanup();
        subscriber.next();
        subscriber.complete();
      };
      /** Completes once the channel closes before taking the buffer. */
      const onClose = (): void => {
        cleanup();
        subscriber.complete();
      };
      channel.send(data);
      if (channel.bufferedAmount <= environment.transfer.bufferLow) {
        subscriber.next();
        subscriber.complete();
        return;
      }
      channel.addEventListener('bufferedamountlow', onLow);
      channel.addEventListener('close', onClose);
      return cleanup;
    });
  }

  /**
   * Waits until the send buffer is empty or the channel closes underfoot.
   * @param channel Open data channel.
   * @returns Observable completing when the buffer reaches zero.
   */
  private drain(channel: DataChannelSource): Observable<void> {
    return new Observable<void>((subscriber) => {
      if (channel.readyState !== 'open') {
        subscriber.complete();
        return;
      }
      if (channel.bufferedAmount === 0) {
        subscriber.next();
        subscriber.complete();
        return;
      }
      channel.bufferedAmountLowThreshold = 0;
      /** Stops listening for the buffer to empty. */
      const cleanup = (): void => {
        channel.removeEventListener('bufferedamountlow', onLow);
        channel.removeEventListener('close', onClose);
      };
      /** Restores the threshold and completes once the buffer is empty. */
      const onLow = (): void => {
        channel.bufferedAmountLowThreshold = environment.transfer.bufferLow;
        cleanup();
        subscriber.next();
        subscriber.complete();
      };
      /** Completes once the channel closes before the buffer empties. */
      const onClose = (): void => {
        cleanup();
        subscriber.complete();
      };
      channel.addEventListener('bufferedamountlow', onLow);
      channel.addEventListener('close', onClose);
      return cleanup;
    });
  }
}
