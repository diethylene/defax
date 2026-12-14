import { Injectable, inject } from '@angular/core';
import type { ControlFrame } from '@contract/channel/control-frame.model';
import { Accept } from '@contract/signal/payload.model';
import {
  concat,
  concatMap,
  filter,
  finalize,
  from,
  ignoreElements,
  map,
  merge,
  type Observable,
  of,
  range,
  share,
  switchMap,
  take,
  tap,
} from 'rxjs';
import { environment } from '../../../environments/environment';
import { bytesUpTo } from '../../shared/utils/bytes-up-to.util';
import { decodeJson } from '../../shared/utils/decode-json.util';
import { paceBytesBy } from '../../shared/utils/pace-bytes-by.util';
import type { RtcChannel } from '../interfaces/rtc-channel.interface';
import type { TransferRoute } from '../interfaces/transfer.interface';
import type { TransferEvent } from '../types/transfer-event.type';
import { failOnLoss } from '../utils/fail-on-loss.util';
import { routeEventsOf } from '../utils/route-events.util';
import { SignalingService } from './signaling.service';
import { WebRtcService } from './webrtc.service';

/** Byte ceiling each route sends under, since only relayed bytes are throttled. */
const ceilingByRoute = {
  direct: Number.POSITIVE_INFINITY,
  relay: environment.transfer.relayThrottleBytesPerSecond,
} satisfies Record<TransferRoute, number>;

/** A control frame carrying the receiver's verdict. */
type VerdictFrame = Extract<ControlFrame, { type: 'verify-result' }>;

/**
 * Tells whether a control frame carries the receiver's verdict.
 * @param frame Control frame received from the peer.
 * @returns True for a verdict frame.
 */
const isVerdict = (frame: ControlFrame): frame is VerdictFrame => frame.type === 'verify-result';

/** Pushes one file to the receiver over a data channel. */
@Injectable({ providedIn: 'root' })
export class SendTransferService {
  /** Signaling channel carrying the sealed transfer messages. */
  private readonly signaling = inject(SignalingService);
  /** Opens the data channel the bytes travel over. */
  private readonly webrtc = inject(WebRtcService);

  /**
   * Sends one file once the receiver accepts.
   * @param file File to send.
   * @returns Observable of transfer events.
   */
  send(file: File): Observable<TransferEvent> {
    return this.signaling
      .sealed$('accept', (json) => decodeJson(Accept, json))
      .pipe(
        take(1),
        switchMap(() =>
          concat(of<TransferEvent>({ type: 'started', total: file.size }), this.streamOut(file)),
        ),
      );
  }

  /**
   * Opens the sender channel and pushes the file through it.
   * @param file File to send.
   * @returns Observable of transfer events.
   */
  private streamOut(file: File): Observable<TransferEvent> {
    return this.webrtc.openInitiator().pipe(
      switchMap((channel) => {
        const sent$ = concat(
          this.sendChunks(file, channel),
          channel.drain().pipe(ignoreElements()),
          of<TransferEvent>({ type: 'complete' }),
          this.awaitVerdict(channel),
        );
        const transfer$ = merge(
          sent$,
          // The receiver is only heard once its own wrap has announced the open
          // channel, so closing signaling here never races its store.
          channel.heard$.pipe(
            tap(() => this.signaling.close()),
            ignoreElements(),
          ),
        ).pipe(
          failOnLoss(channel),
          finalize(() => channel.close()),
          share(),
        );
        return concat(
          of<TransferEvent>({ type: 'connected' }),
          merge(routeEventsOf(channel, transfer$), transfer$),
        );
      }),
    );
  }

  /**
   * Sends the file in chunks, pacing each under the live route's ceiling.
   * @param file File to send.
   * @param channel Open data channel.
   * @returns Observable of progress events.
   */
  private sendChunks(file: File, channel: RtcChannel): Observable<TransferEvent> {
    const chunkCount = Math.ceil(file.size / environment.transfer.chunkSize);
    const chunks$ = range(chunkCount).pipe(
      concatMap((index) =>
        from(
          file
            .slice(
              index * environment.transfer.chunkSize,
              (index + 1) * environment.transfer.chunkSize,
            )
            .arrayBuffer(),
        ),
      ),
    );
    const ceiling$ = channel.route$.pipe(map((route) => ceilingByRoute[route]));
    return chunks$.pipe(
      paceBytesBy(ceiling$),
      concatMap((bytes) => channel.send(bytes).pipe(map(() => bytes.byteLength))),
      bytesUpTo(file.size),
      map((sent): TransferEvent => ({ type: 'progress', transferred: sent })),
    );
  }

  /**
   * Waits for the receiver's verdict on the data channel.
   * @param channel Open data channel carrying the verdict.
   * @returns Observable of verified or failed events.
   */
  private awaitVerdict(channel: RtcChannel): Observable<TransferEvent> {
    return channel.control$.pipe(
      filter(isVerdict),
      take(1),
      map(
        (verdict): TransferEvent =>
          verdict.ok ? { type: 'verified' } : { type: 'failed', error: 'verification-failed' },
      ),
    );
  }
}
