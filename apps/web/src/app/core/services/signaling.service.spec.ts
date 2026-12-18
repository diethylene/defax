import { Injector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { FileMetadata } from '@contract/signal/file-metadata.model';
import type { Identity } from '@contract/signal/identity.model';
import type { ReceiveCode } from '@web/core/utils/passcode.util';
import { firstValueFrom, timeout } from 'rxjs';
import { beforeEach, describe, expect, it } from 'vitest';
import { BroadcastChannelTransport } from './broadcast-channel-transport.service';
import { HandshakeCryptoService } from './handshake-crypto.service';
import { HandshakeEventsService } from './handshake-events.service';
import { ObservedHandshakeService } from './observed-handshake.service';
import { SignalTransport } from './signal-transport.service';
import { SignalingService } from './signaling.service';

const initiatorIdentity: Identity = {
  browser: 'Chrome 122',
  os: 'macOS',
  timeZone: 'Europe/London',
  language: 'en-GB',
};

const responderIdentity: Identity = {
  browser: 'Firefox 121',
  os: 'Windows',
  timeZone: 'America/New_York',
  language: 'en-US',
};

const file: FileMetadata = {
  name: 'report.pdf',
  size: 12345,
  mime: 'application/pdf',
  extension: 'pdf',
  lastModified: 1700000000000,
};

const createSignaling = (transport: SignalTransport): SignalingService => {
  return Injector.create({
    providers: [
      { provide: SignalTransport, useValue: transport },
      { provide: ObservedHandshakeService, useClass: ObservedHandshakeService },
      { provide: HandshakeCryptoService, useClass: HandshakeCryptoService },
      { provide: HandshakeEventsService, useClass: HandshakeEventsService },
      { provide: SignalingService, useClass: SignalingService },
    ],
  }).get(SignalingService);
};

/**
 * Builds a transport inside the testing injection context.
 * @returns A fresh transport.
 */
const broadcastTransport = (): BroadcastChannelTransport =>
  TestBed.runInInjectionContext(() => new BroadcastChannelTransport());

beforeEach(() => {
  TestBed.configureTestingModule({});
});

describe('SignalingService', () => {
  it('establishes a connection and exchanges peer info', async () => {
    const initiatorTransport = broadcastTransport();
    const responderTransport = broadcastTransport();
    const initiator = createSignaling(initiatorTransport);
    const responder = createSignaling(responderTransport);

    const session = await firstValueFrom(initiator.createSession());
    const code: ReceiveCode = { roomId: session.roomId, password: session.password };

    const [initiatorResult, responderResult] = await Promise.all([
      firstValueFrom(initiator.connectAsInitiator(session, initiatorIdentity, file)),
      firstValueFrom(responder.connectAsResponder(code, responderIdentity)),
    ]);

    expect(initiatorResult.sas).toBe(responderResult.sas);
    expect(initiatorResult.peerIdentity).toEqual(responderIdentity);
    expect(responderResult.peerIdentity).toEqual(initiatorIdentity);
    expect(responderResult.fileInfo).toEqual(file);
  });
});

describe('SignalingService connectionLost$', () => {
  describe('success', () => {
    it('forwards a loss the transport reports during the handshake', async () => {
      const transport = broadcastTransport();
      const signaling = createSignaling(transport);
      const lost = firstValueFrom(signaling.connectionLost$.pipe(timeout(500)));

      const session = await firstValueFrom(signaling.createSession());
      const peer = new BroadcastChannel(`room-${session.roomId}`);
      peer.postMessage({ type: 'error', code: 'peer-failed' });

      await expect(lost).resolves.toBe('peer-lost');

      peer.close();
      signaling.close();
    });
  });
});
