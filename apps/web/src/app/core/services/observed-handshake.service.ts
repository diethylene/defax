import { Injectable, inject } from '@angular/core';
import { type Observable, tap } from 'rxjs';
import type { HandshakeResult, InitiatorSession } from '../interfaces/handshake.interface';
import type { ReceiveCode } from '../utils/passcode.util';
import { HandshakeService } from './handshake.service';
import { HandshakeEventsService } from './handshake-events.service';
import type { SignalTransport } from './signal-transport.service';

/** Handshake service that reports when the session keys are derived. */
@Injectable({ providedIn: 'root' })
export class ObservedHandshakeService extends HandshakeService {
  /** Channel reporting handshake milestones to the store. */
  private readonly events = inject(HandshakeEventsService);

  /**
   * Waits for a peer and completes the handshake as the initiator, reporting derived keys.
   * @param transport Transport carrying the handshake messages.
   * @param session Session created by this side.
   * @returns Observable of the signalling key, sas, and room id.
   */
  override runAsInitiator(
    transport: SignalTransport,
    session: InitiatorSession,
  ): Observable<HandshakeResult> {
    return super
      .runAsInitiator(transport, session)
      .pipe(tap(() => this.events.reportKeysDerived()));
  }

  /**
   * Joins a room and completes the handshake as the responder, reporting derived keys.
   * @param transport Transport carrying the handshake messages.
   * @param code Parsed code carrying the room id and password.
   * @returns Observable of the signalling key, sas, and room id.
   */
  override runAsResponder(
    transport: SignalTransport,
    code: ReceiveCode,
  ): Observable<HandshakeResult> {
    return super.runAsResponder(transport, code).pipe(tap(() => this.events.reportKeysDerived()));
  }
}
