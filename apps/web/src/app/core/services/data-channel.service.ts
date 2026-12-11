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
  Subject,
  Subscription,
  shareReplay,
  switchMap,
  take,
} from 'rxjs';
import { environment } from '../../../environments/environment';
import { decodeJson } from '../../shared/utils/decode-json.util';
import { idleAfter } from '../../shared/utils/idle-after.util';
import type { RtcChannel } from '../interfaces/rtc-channel.interface';
import type { TransferRoute } from '../interfaces/transfer.interface';
import type { DataChannelSource } from '../types/data-channel-source.type';
import type { PeerConnectionSource } from '../types/peer-connection-source.type';
import { routeFromStats } from '../utils/route-from-stats.util';

/** Decodes one control frame from a string frame, ignoring undecodable text. */
const decodeControlFrame = Option.liftThrowable((json: string) => decodeJson(ControlFrame, json));

/**
 * Tells whether a data-channel frame carries text.
 * @param data Frame content as the channel delivered it.
 * @returns True for a control frame candidate.
 */
const isTextFrame = (data: unknown): data is string => typeof data === 'string';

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
    channel.binaryType = 'arraybuffer';
    channel.bufferedAmountLowThreshold = environment.transfer.bufferLow;
    const route$ = this.routeStream(peer);
    const frames = new Subject<void>();
    const messages = new Subject<ArrayBuffer>();
    const controls = new Subject<ControlFrame>();
    const lost = new Subject<void>();
    const lifecycle = new Subscription();

    /** Stops every listener and timer, and reports the channel lost once. */
    const reportLost = (): void => {
      if (lost.isStopped) return;
      lost.next();
      lost.complete();
      lifecycle.unsubscribe();
    };

    /**
     * Emits one decodable control frame, dropping heartbeats.
     * @param text String frame as the channel delivered it.
     */
    const readControl = (text: string): void => {
      const frame = Option.getOrNull(decodeControlFrame(text));
      if (frame?.type !== 'verify-result') return;
      controls.next(frame);
    };

    /**
     * Routes one inbound frame, counting every frame as proof of life.
     * @param event Message event the channel delivered.
     */
    const readFrame = (event: MessageEvent): void => {
      frames.next();
      if (isTextFrame(event.data)) {
        readControl(event.data);
        return;
      }
      if (event.data instanceof ArrayBuffer) messages.next(event.data);
    };

    lifecycle.add(fromEvent<MessageEvent>(channel, 'message').subscribe(readFrame));
    lifecycle.add(frames.pipe(idleAfter(CHANNEL_HEARTBEAT.idleMs)).subscribe(() => reportLost()));
    lifecycle.add(
      interval(CHANNEL_HEARTBEAT.pingMs).subscribe(() =>
        this.sendControl(channel, { type: 'ping' }),
      ),
    );
    lifecycle.add(fromEvent(channel, 'close').subscribe(() => reportLost()));
    lifecycle.add(
      fromEvent(peer, 'connectionstatechange')
        .pipe(filter(() => peer.connectionState === 'failed'))
        .subscribe(() => reportLost()),
    );

    return {
      send: (data) => this.sendData(channel, data),
      messages$: messages.asObservable(),
      drain: () => this.drain(channel),
      close: () => {
        // The close listener goes before the channel closes, so our own close
        // never reports the peer lost.
        lifecycle.unsubscribe();
        lost.complete();
        channel.close();
        peer.close();
      },
      route$,
      sendControl: (frame) => this.sendControl(channel, frame),
      control$: controls.asObservable(),
      lost$: lost.asObservable(),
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
