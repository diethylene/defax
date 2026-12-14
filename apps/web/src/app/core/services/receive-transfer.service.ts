import { Injectable, inject } from '@angular/core';
import { CHANNEL_HEARTBEAT } from '@contract/channel/channel-heartbeat.constant';
import * as Match from 'effect/Match';
import {
  catchError,
  concat,
  concatMap,
  defer,
  EMPTY,
  finalize,
  ignoreElements,
  last,
  map,
  merge,
  type Observable,
  of,
  race,
  share,
  switchMap,
  tap,
  timer,
} from 'rxjs';
import { bytesUpTo } from '../../shared/utils/bytes-up-to.util';
import type { ReceiveRequest } from '../interfaces/receive-request.interface';
import type { RtcChannel } from '../interfaces/rtc-channel.interface';
import type { TransferEvent } from '../types/transfer-event.type';
import { failOnLoss } from '../utils/fail-on-loss.util';
import { routeEventsOf } from '../utils/route-events.util';
import { HashService } from './hash.service';
import { SignalingService } from './signaling.service';
import { StorageService } from './storage.service';
import { WebRtcService } from './webrtc.service';

/** Takes one file from the sender over a data channel. */
@Injectable({ providedIn: 'root' })
export class ReceiveTransferService {
  /** Signaling channel carrying the sealed transfer messages. */
  private readonly signaling = inject(SignalingService);
  /** Opens the data channel the bytes travel over. */
  private readonly webrtc = inject(WebRtcService);
  /** Stores received chunks until they are assembled. */
  private readonly storage = inject(StorageService);
  /** Hashes the assembled file to verify it. */
  private readonly hash = inject(HashService);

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
          const transfer$ = merge(
            concat(received$.pipe(failOnLoss(channel)), this.awaitPeerClose(channel)),
            // The sender is only heard once its own wrap has announced the open
            // channel, so closing signaling here never races its store.
            channel.heard$.pipe(
              tap(() => this.signaling.close()),
              ignoreElements(),
            ),
          ).pipe(
            finalize(() => channel.close()),
            share(),
          );
          return concat(
            of<TransferEvent>({ type: 'started', total: input.metadata.size }),
            of<TransferEvent>({ type: 'connected' }),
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
    return channel.messages$.pipe(
      concatMap((chunk) => this.storage.storeChunk(chunk).pipe(map(() => chunk.byteLength))),
      bytesUpTo(total),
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
 * Tells whether the origin has room for the incoming file.
 * @param estimate Storage estimate for the origin.
 * @param size Bytes the file will occupy.
 * @returns True when the free quota covers the file.
 */
const hasRoomFor = (estimate: StorageEstimate, size: number): boolean => {
  const available = (estimate.quota ?? Number.POSITIVE_INFINITY) - (estimate.usage ?? 0);
  return size <= available;
};
