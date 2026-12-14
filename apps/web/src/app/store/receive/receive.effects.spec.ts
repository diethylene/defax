import { TestBed } from '@angular/core/testing';
import type { FileMetadata } from '@contract/signal/file-metadata.model';
import type { Identity } from '@contract/signal/identity.model';
import { decodeRoomId } from '@contract/signal/room-id.model';
import { provideEffects } from '@ngrx/effects';
import { provideStore, Store } from '@ngrx/store';
import { SignalingService } from '@web/core/services/signaling.service';
import type { SignalLoss } from '@web/core/types/signal-loss.type';
import type { ReceiveCode } from '@web/core/utils/passcode.util';
import * as Option from 'effect/Option';
import { EMPTY, filter, firstValueFrom, of, Subject, take, throwError } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { ReceiveActions } from './receive.actions';
import { connect$, connectionLost$, startTransfer$ } from './receive.effects';
import { receiveFeature } from './receive.reducer';
import type { ReceiveStatus } from './receive-transitions';

const peerIdentity: Identity = {
  browser: 'Chrome 122',
  os: 'macOS',
  timeZone: 'Europe/London',
  language: 'en-GB',
};

const fileInfo: FileMetadata = {
  name: 'report.pdf',
  size: 12345,
  mime: 'application/pdf',
  extension: 'pdf',
  lastModified: 0,
};

/**
 * Wires the receive slice with a fake signaling service.
 * @param connectAsResponder What the fake responder connection does.
 */
const configure = (connectAsResponder: () => unknown): void => {
  TestBed.configureTestingModule({
    providers: [
      provideStore({ receive: receiveFeature.reducer }),
      provideEffects({ connect$, startTransfer$ }),
      {
        provide: SignalingService,
        useValue: {
          connectAsResponder,
          close: () => undefined,
          disconnect: () => undefined,
          peerDisconnected$: EMPTY,
          peerFileHash$: EMPTY,
        },
      },
    ],
  });
};

const code: ReceiveCode = {
  roomId: Option.getOrThrow(decodeRoomId('123456')),
  password: 'apple-bird',
};

/**
 * Resolves with the first status the predicate accepts.
 * @param status Predicate picking the status to wait for.
 * @returns The matching status.
 */
const statusWhere = (status: (value: ReceiveStatus) => boolean): Promise<ReceiveStatus> =>
  firstValueFrom(
    TestBed.inject(Store).select(receiveFeature.selectStatus).pipe(filter(status), take(1)),
  );

describe('connect$', () => {
  describe('success', () => {
    it('dispatches the sas when the connection is established', async () => {
      configure(() => of({ sas: '654321', peerIdentity, fileInfo }));

      const confirmed = statusWhere((status) => status._tag === 'Confirming');

      TestBed.inject(Store).dispatch(ReceiveActions.codeEntered({ code }));

      await expect(confirmed).resolves.toEqual({
        _tag: 'Confirming',
        sas: '654321',
        peerIdentity,
        file: fileInfo,
        digest: undefined,
      });
    });
  });

  describe('invariants', () => {
    it('dispatches handshake failed when the connection errors', async () => {
      configure(() => throwError(() => new Error('invalid code')));

      const failed = statusWhere((status) => status._tag === 'Failed');

      TestBed.inject(Store).dispatch(ReceiveActions.codeEntered({ code }));

      await expect(failed).resolves.toEqual({ _tag: 'Failed', error: 'handshake-failed' });
    });
  });
});

describe('connectionLost$', () => {
  describe('success', () => {
    it('emits Connection Lost with the reason the transport reports', async () => {
      const losses = new Subject<SignalLoss>();
      TestBed.configureTestingModule({
        providers: [{ provide: SignalingService, useValue: { connectionLost$: losses } }],
      });

      const emitted = firstValueFrom(TestBed.runInInjectionContext(connectionLost$).pipe(take(1)));

      losses.next('connection-lost');

      await expect(emitted).resolves.toEqual(
        ReceiveActions.connectionLost({ reason: 'connection-lost' }),
      );
    });
  });
});
