import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { open, seal } from '../../shared/utils/aead.util';
import type { HandshakeResult } from '../interfaces/handshake.interface';
import { signalAad } from '../utils/signal-aad.util';
import { BroadcastChannelTransport } from './broadcast-channel-transport.service';
import { HandshakeService } from './handshake.service';

/**
 * Builds a transport inside the testing injection context.
 * @returns A fresh transport.
 */
const transport = (): BroadcastChannelTransport =>
  TestBed.runInInjectionContext(() => new BroadcastChannelTransport());

const runHandshakePair = async (
  initiatorPassword: string,
  responderPassword: string,
): Promise<{
  initiatorResult: HandshakeResult;
  responderResult: HandshakeResult;
}> => {
  const initiatorTransport = transport();
  const responderTransport = transport();
  const initiator = TestBed.runInInjectionContext(() => new HandshakeService());
  const responder = TestBed.runInInjectionContext(() => new HandshakeService());

  const { roomId, sid } = await firstValueFrom(initiatorTransport.createRoom());
  const [initiatorResult, responderResult] = await Promise.all([
    firstValueFrom(
      initiator.runAsInitiator(initiatorTransport, {
        roomId,
        sid,
        password: initiatorPassword,
      }),
    ),
    firstValueFrom(
      responder.runAsResponder(responderTransport, { roomId, password: responderPassword }),
    ),
  ]);

  return { initiatorResult, responderResult };
};

beforeEach(() => {
  TestBed.configureTestingModule({});
});

describe('HandshakeService', () => {
  it('derives the same sas and room id on both sides', async () => {
    const pair = await runHandshakePair('apple-bird', 'apple-bird');

    expect(pair.initiatorResult.sas).toBe(pair.responderResult.sas);
    expect(pair.initiatorResult.roomId).toBe(pair.responderResult.roomId);
  });

  it('derives a signaling key that round-trips across peers', async () => {
    const pair = await runHandshakePair('apple-bird', 'apple-bird');
    const { roomId } = pair.initiatorResult;

    const sealed = await seal(
      pair.responderResult.signalingKey,
      new TextEncoder().encode('hello defax'),
      signalAad(roomId, 'responder', 'file'),
    );
    const opened = await open(
      pair.initiatorResult.signalingKey,
      sealed,
      signalAad(roomId, 'responder', 'file'),
    );

    expect(new TextDecoder().decode(opened)).toBe('hello defax');
  });

  it('derives different sas for mismatched passwords', async () => {
    const pair = await runHandshakePair('apple-bird', 'bird-cat');

    expect(pair.initiatorResult.sas).not.toBe(pair.responderResult.sas);
  });
});
