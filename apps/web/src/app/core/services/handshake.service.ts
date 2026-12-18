import { Injectable, injectAsync } from '@angular/core';
import { encodeBase64Url } from '@contract/signal/base64url.util';
import type { RoomId } from '@contract/signal/room-id.model';
import { type Sid, sidToBytes } from '@contract/signal/sid.model';
import { combineLatest, defer, filter, from, map, type Observable, switchMap, take } from 'rxjs';
import type { HandshakeResult, InitiatorSession } from '../interfaces/handshake.interface';
import type { HandshakeKeyPair } from '../interfaces/handshake-key-pair.interface';
import type { ReceiveCode } from '../utils/passcode.util';
import { deriveSessionKeys } from '../utils/session-keys.util';
import type { SignalMessage } from '../utils/signal-message.util';
import type { HandshakeCryptoService } from './handshake-crypto.service';
import type { SignalTransport } from './signal-transport.service';

/** PAKE message carrying the sender's public key. */
type PakeMessage = Extract<SignalMessage, { type: 'pake' }>;

/** Message announcing that a peer joined the room. */
type PeerJoinedMessage = Extract<SignalMessage, { type: 'peer-joined' }>;

/** Runs the CPace handshake and derives the signalling key. */
@Injectable({ providedIn: 'root' })
export class HandshakeService {
  /** Loads the CPace math when a handshake starts. */
  private readonly crypto = injectAsync(() =>
    import('./handshake-crypto.service').then((m) => m.HandshakeCryptoService),
  );

  /**
   * Waits for a peer and completes the handshake as the initiator.
   * @param transport Transport carrying the handshake messages.
   * @param session Session created by this side.
   * @returns Observable of the signalling key, sas, and room id.
   */
  runAsInitiator(
    transport: SignalTransport,
    session: InitiatorSession,
  ): Observable<HandshakeResult> {
    const { roomId, sid, password } = session;

    return combineLatest([this.peerJoined(transport), from(this.crypto())]).pipe(
      switchMap(([, crypto]) => {
        const keyPair = crypto.deriveKeyPair(sid, password);
        transport.send({ type: 'pake', y: encodeBase64Url(keyPair.publicKey) });
        return this.peerPake(transport).pipe(
          map((value) => crypto.decodePeerKey(value)),
          switchMap((peerPublicKey) =>
            this.finish(crypto, keyPair, peerPublicKey, sid, roomId, true),
          ),
        );
      }),
    );
  }

  /**
   * Joins a room and completes the handshake as the responder.
   * @param transport Transport carrying the handshake messages.
   * @param code Parsed code carrying the room id and password.
   * @returns Observable of the signalling key, sas, and room id.
   */
  runAsResponder(transport: SignalTransport, code: ReceiveCode): Observable<HandshakeResult> {
    const { roomId, password } = code;

    return combineLatest([
      this.peerPake(transport),
      defer(() => transport.joinRoom(roomId)),
      from(this.crypto()),
    ]).pipe(
      switchMap(([peerPake, sid, crypto]) => {
        const peerPublicKey = crypto.decodePeerKey(peerPake);
        const keyPair = crypto.deriveKeyPair(sid, password);
        transport.send({ type: 'pake', y: encodeBase64Url(keyPair.publicKey) });
        return this.finish(crypto, keyPair, peerPublicKey, sid, roomId, false);
      }),
    );
  }

  /**
   * Waits for the peer to join the room.
   * @param transport Transport carrying the handshake messages.
   * @returns Observable of the join announcement.
   */
  private peerJoined(transport: SignalTransport): Observable<PeerJoinedMessage> {
    return transport.messages$.pipe(
      filter((message): message is PeerJoinedMessage => message.type === 'peer-joined'),
      take(1),
    );
  }

  /**
   * Waits for the peer's PAKE message.
   * @param transport Transport carrying the handshake messages.
   * @returns Observable of the peer's base64url public key.
   */
  private peerPake(transport: SignalTransport): Observable<string> {
    return transport.messages$.pipe(
      filter((message): message is PakeMessage => message.type === 'pake'),
      map((message) => message.y),
      take(1),
    );
  }

  /**
   * Derives the implicit session key, and the session keys from it.
   * @param crypto Loaded CPace math service.
   * @param keyPair Own CPace secret and public key.
   * @param peerPublicKey Peer public key.
   * @param sid Session id both peers share.
   * @param roomId Room the handshake ran in.
   * @param ownIsInitiator Whether this side initiated the handshake.
   * @returns Observable of the signalling key, sas, and room id.
   */
  private finish(
    crypto: HandshakeCryptoService,
    keyPair: HandshakeKeyPair,
    peerPublicKey: Uint8Array,
    sid: Sid,
    roomId: RoomId,
    ownIsInitiator: boolean,
  ): Observable<HandshakeResult> {
    const sidBytes = sidToBytes(sid);
    const isk = crypto.deriveIsk(keyPair, peerPublicKey, sid, ownIsInitiator);

    // Noble types widen to ArrayBufferLike; WebCrypto requires ArrayBuffer.
    return from(deriveSessionKeys(isk as Uint8Array<ArrayBuffer>, sidBytes)).pipe(
      map(({ signalingKey, sas }) => ({ signalingKey, sas, roomId })),
    );
  }
}
