import { Injectable, inject } from '@angular/core';
import { CHANNEL_HEARTBEAT } from '@contract/channel/channel-heartbeat.constant';
import type { ControlFrame } from '@contract/channel/control-frame.model';
import { Accept } from '@contract/signal/payload.model';
import * as Match from 'effect/Match';
import {
  catchError,
  concat,
  concatMap,
  defer,
  distinctUntilChanged,
  EMPTY,
  filter,
  finalize,
  from,
  ignoreElements,
  last,
  map,
  merge,
  Observable,
  of,
  race,
  range,
  scan,
  share,
  switchMap,
  take,
  takeUntil,
  takeWhile,
  timer,
} from 'rxjs';
import { environment } from '../../../environments/environment';
import { decodeJson } from '../../shared/utils/decode-json.util';
import { paceBytesBy } from '../../shared/utils/pace-bytes-by.util';
import type { ReceiveRequest } from '../interfaces/receive-request.interface';
import type { RtcChannel } from '../interfaces/rtc-channel.interface';
import type { TransferRoute } from '../interfaces/transfer.interface';
import type { TransferEvent } from '../types/transfer-event.type';
import { HashService } from './hash.service';
import { SignalingService } from './signaling.service';
import { StorageService } from './storage.service';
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

/** Moves file bytes over a WebRTC data channel. */
@Injectable({ providedIn: 'root' })
export class TransferService {
  /** Signaling channel carrying the sealed transfer messages. */
  private readonly signaling = inject(SignalingService);
  /** Opens the data channel the bytes travel over. */
  private readonly webrtc = inject(WebRtcService);
  /** Stores received chunks until they are assembled. */
  private readonly storage = inject(StorageService);
  /** Hashes the assembled file to verify it. */
  private readonly hash = inject(HashService);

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
   * Receives one file once there is room for it.
   * @param input Metadata and digest the sender announced.
   * @returns Observable of transfer events.
   */
  receive(input: ReceiveRequest): Observable<TransferEvent> {
    return this.storage.open().pipe(
      switchMap(() => this.storage.estimate()),
      switchMap((estimate) =>
        hasRoomFor(estimate, input.metadata.size)
          ? this.receiveIn(input)
          : of<TransferEvent>({
              type: 'failed',
              error: 'storage-full',
            }),
      ),
      finalize(() => this.storage.close()),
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
        const transfer$ = sent$.pipe(
          failOnLoss(channel),
          finalize(() => channel.close()),
          share(),
        );
        return merge(routeEventsOf(channel, transfer$), transfer$);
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
      scan((sent, byteLength) => sent + byteLength, 0),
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

  /**
   * Accepts the offer, opens the receiver channel and stores the chunks.
   * @param input Metadata and digest the sender announced.
   * @returns Observable of transfer events.
   */
  private receiveIn(input: ReceiveRequest): Observable<TransferEvent> {
    return defer(() => {
      this.sendAccept();
      return this.webrtc.openResponder().pipe(
        switchMap((channel) => {
          const received$ = concat(
            this.receiveChunks(channel, input.metadata.size),
            this.verifyAndFinish(input, channel),
          );
          const transfer$ = concat(
            received$.pipe(failOnLoss(channel)),
            this.awaitPeerClose(channel),
          ).pipe(
            finalize(() => channel.close()),
            share(),
          );
          return concat(
            of<TransferEvent>({ type: 'started', total: input.metadata.size }),
            merge(routeEventsOf(channel, transfer$), transfer$),
          );
        }),
      );
    });
  }

  /**
   * Keeps the channel open until the sender closes it or it stays idle.
   * @param channel Open data channel that carried the verdict.
   * @returns Observable completing once the channel is done.
   */
  private awaitPeerClose(channel: RtcChannel): Observable<never> {
    return race(channel.lost$, timer(CHANNEL_HEARTBEAT.idleMs)).pipe(ignoreElements());
  }

  /**
   * Stores incoming chunks until the received bytes reach the announced size.
   * @param channel Open data channel.
   * @param total Bytes the sender announced.
   * @returns Observable of progress events.
   */
  private receiveChunks(channel: RtcChannel, total: number): Observable<TransferEvent> {
    return total === 0
      ? EMPTY
      : channel.messages$.pipe(
          concatMap((chunk) => this.storage.storeChunk(chunk).pipe(map(() => chunk.byteLength))),
          scan((received, byteLength) => received + byteLength, 0),
          takeWhile((received) => received < total, true),
          map(
            (received): TransferEvent => ({
              type: 'progress',
              transferred: received,
            }),
          ),
        );
  }

  /**
   * Assembles the stored chunks and verifies the result.
   * @param input Metadata and digest the sender announced.
   * @param channel Open data channel the verdict travels on.
   * @returns Observable of complete, verified or failed events.
   */
  private verifyAndFinish(input: ReceiveRequest, channel: RtcChannel): Observable<TransferEvent> {
    return concat(
      of<TransferEvent>({ type: 'complete' }),
      this.storage
        .assemble(input.metadata.mime)
        .pipe(switchMap((blob) => this.hashAndCompare(blob, input, channel))),
    );
  }

  /**
   * Hashes the assembled file and compares it with the announced digest.
   * @param blob Assembled file contents.
   * @param input Metadata and digest the sender announced.
   * @param channel Open data channel the verdict travels on.
   * @returns Observable of verified or failed events.
   */
  private hashAndCompare(
    blob: Blob,
    input: ReceiveRequest,
    channel: RtcChannel,
  ): Observable<TransferEvent> {
    const file = new File([blob], input.metadata.name, {
      type: input.metadata.mime,
      lastModified: input.metadata.lastModified,
    });
    return this.hash.hashFile(file).pipe(
      last(),
      map((event) =>
        Match.value(event).pipe(
          Match.discriminator('type')('complete', (e) => e.digest),
          Match.orElse(() => {
            throw new Error('hash did not complete');
          }),
        ),
      ),
      switchMap((digest) => this.finishAfterVerify(digest, input, blob, channel)),
    );
  }

  /**
   * Downloads the file when it matches and sends the sender the verdict.
   * @param digest Digest computed from the assembled file.
   * @param input Metadata and digest the sender announced.
   * @param blob Assembled file contents.
   * @param channel Open data channel the verdict travels on.
   * @returns Observable of the verified or failed event.
   */
  private finishAfterVerify(
    digest: string,
    input: ReceiveRequest,
    blob: Blob,
    channel: RtcChannel,
  ): Observable<TransferEvent> {
    const ok = digest === input.digest;
    if (ok) {
      this.storage.download(blob, input.metadata.name);
    }
    channel.sendControl({ type: 'verify-result', ok });
    return of<TransferEvent>(
      ok ? { type: 'verified' } : { type: 'failed', error: 'verification-failed' },
    );
  }

  /** Tells the sender the file was accepted, dropping failures. */
  private sendAccept(): void {
    this.signaling
      .sendSealed('accept', {})
      .pipe(catchError(() => EMPTY))
      .subscribe();
  }
}

/**
 * Emits the channel's live route as transfer events until the transfer ends.
 * @param channel Open data channel carrying the route.
 * @param transfer$ Transfer events whose end stops the route feed.
 * @returns Observable of distinct route events.
 */
const routeEventsOf = (
  channel: RtcChannel,
  transfer$: Observable<TransferEvent>,
): Observable<TransferEvent> =>
  channel.route$.pipe(
    distinctUntilChanged(),
    takeUntil(
      transfer$.pipe(
        filter((event) => event.type === 'complete' || event.type === 'failed'),
        take(1),
      ),
    ),
    map((route): TransferEvent => ({ type: 'route', route })),
  );

/**
 * Fails the stream with peer-lost when the channel is lost before it settles.
 * @param channel Open data channel whose loss ends the transfer.
 * @returns Operator emitting the failure and completing on loss.
 */
const failOnLoss =
  (channel: RtcChannel) =>
  (source: Observable<TransferEvent>): Observable<TransferEvent> =>
    new Observable<TransferEvent>((subscriber) => {
      const loss = channel.lost$.subscribe(() => {
        subscriber.next({ type: 'failed', error: 'peer-lost' });
        subscriber.complete();
      });
      const work = source.subscribe(subscriber);
      return () => {
        work.unsubscribe();
        loss.unsubscribe();
      };
    });

/**
 * Tells whether the origin has room for the incoming file.
 * @param estimate Storage estimate for the origin.
 * @param size Bytes the file will occupy.
 * @returns True when the free quota covers the file.
 */
const hasRoomFor = (estimate: StorageEstimate, size: number): boolean => {
  const available = (estimate.quota ?? Number.POSITIVE_INFINITY) - (estimate.usage ?? 0);
  return size <= available;
};
