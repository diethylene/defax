import { Injectable, inject } from '@angular/core';
import { RtcAnswer, RtcIce, RtcOffer } from '@contract/signal/payload.model';
import type { SealedKind } from '@contract/signal/sealed-kind.model';
import type { IceServer } from '@contract/turn/ice-servers.model';
import * as Result from 'effect/Result';
import {
  catchError,
  defer,
  EMPTY,
  finalize,
  from,
  map,
  Observable,
  ReplaySubject,
  switchMap,
  tap,
  timeout,
} from 'rxjs';
import { environment } from '../../../environments/environment';
import { decodeJson } from '../../shared/utils/decode-json.util';
import { TurnCredentialApiService } from '../api/turn-credential-api.service';
import { DATA_CHANNEL_LABEL } from '../constants/data-channel-label.constant';
import type { IceHandle, RtcChannel } from '../interfaces/rtc-channel.interface';
import { DataChannelService } from './data-channel.service';
import { LinkStatsService } from './link-stats.service';
import { SignalingService } from './signaling.service';

/**
 * Converts a contract ICE server to the browser's shape, dropping absent credentials.
 * @param server Decoded STUN or TURN server entry.
 * @returns The server as RTCPeerConnection expects it.
 */
const toRtcIceServer = (server: IceServer): RTCIceServer => ({
  urls: [...server.urls],
  ...(server.username === undefined ? {} : { username: server.username }),
  ...(server.credential === undefined ? {} : { credential: server.credential }),
});

/** Opens the data channels the transfer runs over. */
@Injectable({ providedIn: 'root' })
export class WebRtcService {
  /** Signaling channel carrying SDP and ICE between the peers. */
  private readonly signaling = inject(SignalingService);
  /** Builds the transfer-facing handle once a channel opens. */
  private readonly channels = inject(DataChannelService);
  /** Client minting the ICE servers the peer connection gathers candidates from. */
  private readonly turnCredentials = inject(TurnCredentialApiService);
  /** Samples link stats while a channel is open. */
  private readonly linkStats = inject(LinkStatsService);

  /**
   * Opens the sender's data channel.
   * @returns Observable emitting the open channel.
   */
  openInitiator(): Observable<RtcChannel> {
    return this.iceServers().pipe(
      switchMap((iceServers) =>
        defer(() => {
          const peer = new RTCPeerConnection({ iceServers });
          const channel = peer.createDataChannel(DATA_CHANNEL_LABEL, {
            ordered: true,
          });
          const ice = this.attachIce(peer);
          return this.negotiateInitiator(peer, channel, ice).pipe(
            finalize(() => {
              ice.dispose();
              if (channel.readyState !== 'open') peer.close();
            }),
          );
        }).pipe(timeout(environment.timeouts.connect)),
      ),
    );
  }

  /**
   * Opens the receiver's data channel.
   * @returns Observable emitting the channel the sender opened.
   */
  openResponder(): Observable<RtcChannel> {
    return this.iceServers().pipe(
      switchMap((iceServers) =>
        defer(() => {
          const peer = new RTCPeerConnection({ iceServers });
          const ice = this.attachIce(peer);
          const incoming = new ReplaySubject<RTCDataChannel>(1);
          peer.ondatachannel = (event) => {
            incoming.next(event.channel);
            incoming.complete();
          };
          // The teardown cannot see the channel, so the peer's own state marks
          // the handover of the peer to the caller.
          return this.negotiateResponder(peer, incoming, ice).pipe(
            finalize(() => {
              ice.dispose();
              if (peer.connectionState !== 'connected') peer.close();
            }),
          );
        }).pipe(timeout(environment.timeouts.connect)),
      ),
    );
  }

  /**
   * Fetches the ICE servers for a peer connection, falling back to STUN only.
   * @returns ICE servers for RTCPeerConnection.
   */
  private iceServers(): Observable<RTCIceServer[]> {
    return this.turnCredentials.getIceServers(environment.apiBaseUrl).pipe(
      map((result) =>
        Result.match(result, {
          onSuccess: (response) => response.iceServers.map(toRtcIceServer),
          onFailure: () => environment.rtc.stunUrls.map((url) => ({ urls: [url] })),
        }),
      ),
    );
  }

  /**
   * Runs the offer side of the negotiation.
   * @param peer Peer connection to negotiate on.
   * @param channel Data channel created before the offer.
   * @param ice Handle holding the peer's ICE candidates.
   * @returns Observable emitting the open channel.
   */
  private negotiateInitiator(
    peer: RTCPeerConnection,
    channel: RTCDataChannel,
    ice: IceHandle,
  ): Observable<RtcChannel> {
    return from(peer.createOffer()).pipe(
      switchMap((offer) => from(peer.setLocalDescription(offer))),
      tap(() => this.sendSignal('rtc-offer', { sdp: peer.localDescription?.sdp ?? '' })),
      switchMap(() =>
        this.signaling.receiveSealed('rtc-answer', (json) => decodeJson(RtcAnswer, json)),
      ),
      switchMap((answer) => from(peer.setRemoteDescription({ type: 'answer', sdp: answer.sdp }))),
      tap(() => ice.flush()),
      switchMap(() => this.openChannel(channel, peer)),
    );
  }

  /**
   * Runs the answer side of the negotiation.
   * @param peer Peer connection to negotiate on.
   * @param incoming Channel the sender opens on this peer.
   * @param ice Handle holding the peer's ICE candidates.
   * @returns Observable emitting the open channel.
   */
  private negotiateResponder(
    peer: RTCPeerConnection,
    incoming: Observable<RTCDataChannel>,
    ice: IceHandle,
  ): Observable<RtcChannel> {
    return this.signaling
      .receiveSealed('rtc-offer', (json) => decodeJson(RtcOffer, json))
      .pipe(
        switchMap((offer) => from(peer.setRemoteDescription({ type: 'offer', sdp: offer.sdp }))),
        tap(() => ice.flush()),
        switchMap(() => from(peer.createAnswer())),
        switchMap((answer) => from(peer.setLocalDescription(answer))),
        tap(() => this.sendSignal('rtc-answer', { sdp: peer.localDescription?.sdp ?? '' })),
        switchMap(() => incoming),
        switchMap((channel) => this.openChannel(channel, peer)),
      );
  }

  /**
   * Bridges the peer's ICE candidates over signaling.
   * @param peer Peer connection the candidates belong to.
   * @returns Handle that flushes or disposes the held candidates.
   */
  private attachIce(peer: RTCPeerConnection): IceHandle {
    const pending: RTCIceCandidateInit[] = [];
    peer.onicecandidate = (event) => {
      this.sendSignal('rtc-ice', {
        candidate: event.candidate?.candidate ?? null,
        sdpMid: event.candidate?.sdpMid ?? null,
        sdpMLineIndex: event.candidate?.sdpMLineIndex ?? null,
      });
    };
    const sub = this.signaling
      .sealed$('rtc-ice', (json) => decodeJson(RtcIce, json))
      .subscribe(({ candidate, sdpMid, sdpMLineIndex }) => {
        if (candidate === null) return;
        const init: RTCIceCandidateInit = { candidate, sdpMid, sdpMLineIndex };
        if (peer.remoteDescription) {
          this.addIceCandidate(peer, init);
        } else {
          pending.push(init);
        }
      });
    return {
      flush: () => {
        for (const init of pending.splice(0)) {
          this.addIceCandidate(peer, init);
        }
      },
      dispose: () => sub.unsubscribe(),
    };
  }

  /**
   * Adds one ICE candidate to the peer, dropping failures.
   * @param peer Peer connection the candidate belongs to.
   * @param init Candidate received from signaling.
   */
  private addIceCandidate(peer: RTCPeerConnection, init: RTCIceCandidateInit): void {
    from(peer.addIceCandidate(init))
      .pipe(catchError(() => EMPTY))
      .subscribe();
  }

  /**
   * Waits until the channel opens, then hands it to the data channel service.
   * @param channel Channel created by either peer.
   * @param peer Peer connection owning the channel.
   * @returns Observable emitting the open channel.
   */
  private openChannel(channel: RTCDataChannel, peer: RTCPeerConnection): Observable<RtcChannel> {
    return new Observable<RTCDataChannel>((subscriber) => {
      const onOpen = (): void => {
        subscriber.next(channel);
        subscriber.complete();
      };
      const onError = (): void => subscriber.error(new Error('data channel error'));
      const onClose = (): void => subscriber.error(new Error('data channel closed'));
      channel.addEventListener('open', onOpen);
      channel.addEventListener('error', onError);
      channel.addEventListener('close', onClose);
      // The channel can already be open by the time this observable is
      // subscribed, in which case the open event has already fired.
      if (channel.readyState === 'open') onOpen();
      return () => {
        channel.removeEventListener('open', onOpen);
        channel.removeEventListener('error', onError);
        channel.removeEventListener('close', onClose);
      };
    }).pipe(
      tap(() => this.linkStats.attach(channel, peer)),
      map(() => this.channels.wrap(channel, peer)),
    );
  }

  /**
   * Sends one sealed signaling message, dropping failures.
   * @param kind Sealed message kind.
   * @param payload Message payload.
   */
  private sendSignal(kind: SealedKind, payload: unknown): void {
    this.signaling
      .sendSealed(kind, payload)
      .pipe(catchError(() => EMPTY))
      .subscribe();
  }
}
