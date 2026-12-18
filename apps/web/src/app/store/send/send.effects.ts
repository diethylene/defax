import { inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { type Action, Store } from '@ngrx/store';
import { HashProgressToastComponent } from '@web/core/components/hash-progress-toast/hash-progress-toast.component';
import * as Match from 'effect/Match';
import * as Option from 'effect/Option';
import {
  catchError,
  concat,
  distinctUntilChanged,
  EMPTY,
  filter,
  map,
  of,
  switchMap,
  take,
  takeUntil,
  tap,
  withLatestFrom,
} from 'rxjs';
import { createRouteToPhaseEffect } from '../../core/effects/route-to-phase.effect';
import type { TransferProgressSample } from '../../core/effects/transfer-sampling.effect';
import { createTransferSamplingEffect } from '../../core/effects/transfer-sampling.effect';
import { HashService } from '../../core/services/hash.service';
import { IdentityService } from '../../core/services/identity.service';
import { SendTransferService } from '../../core/services/send-transfer.service';
import { SignalingService } from '../../core/services/signaling.service';
import type { TransferErrorTag } from '../../core/types/transfer-event.type';
import {
  type TransferEventActionSink,
  transferEventActionFor,
} from '../../core/utils/transfer-event-action.util';
import { timeTransferEvents } from '../../core/utils/transfer-event-time.util';
import { ToastService } from '../../shared/services/toast.service';
import type { FileHashEvent } from '../../shared/utils/hash-protocol.interface';
import { SendActions } from './send.actions';
import {
  hashOf,
  selectSendFileName,
  selectSendPhase,
  selectSendStatus,
  transferProgressOf,
} from './send.selectors';
import type { SendPhase } from './send-phase.type';
import { routeForPhase } from './send-phase.util';
import type { SendErrorTag, SendStatus } from './send-transitions';

/** Store tag for each reason the transfer service reports. */
const sendErrorFor = {
  'storage-full': 'transfer-failed',
  'verification-failed': 'verification-failed',
  'peer-lost': 'peer-lost',
} satisfies Record<TransferErrorTag, SendErrorTag>;

/** Send actions each transfer event becomes. */
const sendSink: TransferEventActionSink = {
  started: (total) => SendActions.transferStarted({ total }),
  connected: () => SendActions.transferConnected(),
  route: (route) => SendActions.transferRouted({ route }),
  progress: (sent) => SendActions.transferProgress({ sent }),
  complete: () => SendActions.transferComplete(),
  verified: (elapsed) => SendActions.transferVerified({ elapsed }),
  failed: (error) => SendActions.transferFailed({ error: sendErrorFor[error] }),
};

/**
 * Turns one hash event into the action the store expects.
 * @param event Event reported by the hash service.
 * @returns The matching send action.
 */
const hashActionFor = (event: FileHashEvent): Action =>
  Match.value(event).pipe(
    Match.discriminator('type')('progress', ({ processed }) =>
      SendActions.hashProgress({ processed }),
    ),
    Match.discriminator('type')('complete', ({ digest }) => SendActions.hashComplete({ digest })),
    Match.exhaustive,
  );

/**
 * Tells whether the peer is matched and the transfer can carry a digest.
 * @param status Current send status.
 * @returns True once the handshake completed.
 */
const isConnected = (status: SendStatus): boolean =>
  Match.value(status).pipe(
    Match.tag('SasConfirm', 'Transferring', 'Verifying', 'Done', () => true),
    Match.orElse(() => false),
  );

/** Navigates to the route that matches the send status. */
export const sendRouteToPhase$ = createRouteToPhaseEffect<SendPhase, SendPhase>({
  selectStatus: selectSendPhase,
  phaseForStatus: (phase) => phase,
  routeForPhase,
  flowRoot: routeForPhase('idle'),
});

/**
 * Bytes the send reports while a transfer runs.
 * @param status Current send status.
 * @returns Bytes moved and total bytes, or undefined before the transfer starts.
 */
const sendBytesOf = (status: SendStatus): TransferProgressSample | undefined =>
  Option.match(Option.fromUndefinedOr(transferProgressOf(status)), {
    onNone: () => undefined,
    onSome: ({ sent, total }) => ({ transferred: sent, total }),
  });

/** Samples the transfer speed while the send moves bytes. */
export const sendSampling$ = createTransferSamplingEffect<SendStatus>({
  selectStatus: selectSendStatus,
  progressOf: sendBytesOf,
});

/** Creates the room and runs the handshake when a file is chosen. */
export const sendStartSession$ = createEffect(
  (
    actions$ = inject(Actions),
    store = inject(Store),
    signaling = inject(SignalingService),
    identity = inject(IdentityService),
  ) =>
    actions$.pipe(
      ofType(SendActions.fileSelected),
      withLatestFrom(store.select(selectSendStatus)),
      switchMap(([, status]) =>
        Match.value(status).pipe(
          Match.tag('AwaitingPeer', ({ metadata }) =>
            signaling.createSession().pipe(
              switchMap((session) =>
                concat(
                  of(
                    SendActions.roomCreated({ roomId: session.roomId }),
                    SendActions.passwordGenerated({ password: session.password }),
                  ),
                  signaling.connectAsInitiator(session, identity.detect(), metadata).pipe(
                    map(({ sas, peerIdentity }) => SendActions.sasComputed({ sas, peerIdentity })),
                    catchError(() => of(SendActions.handshakeFailed())),
                  ),
                ),
              ),
              catchError(() => of(SendActions.roomFailed())),
            ),
          ),
          Match.orElse(() => EMPTY),
        ),
      ),
    ),
  { functional: true },
);

/** Closes the signalling room when the send is reset. */
export const sendCloseRoom$ = createEffect(
  (actions$ = inject(Actions), signaling = inject(SignalingService)) =>
    actions$.pipe(
      ofType(SendActions.reset),
      tap(() => signaling.close()),
    ),
  { dispatch: false, functional: true },
);

/** Disconnects from the peer when the send is cancelled. */
export const sendDisconnect$ = createEffect(
  (actions$ = inject(Actions), signaling = inject(SignalingService)) =>
    actions$.pipe(
      ofType(SendActions.disconnect),
      tap(() => signaling.disconnect()),
    ),
  { dispatch: false, functional: true },
);

/** Resets the send when the receiver cancels. */
export const sendPeerDisconnected$ = createEffect(
  (signaling = inject(SignalingService), toast = inject(ToastService)) =>
    signaling.peerDisconnected$.pipe(
      filter((notice) => notice.cancelledBy === 'receiver'),
      tap(() => toast.warning('The receiver canceled the transfer.')),
      map(() => SendActions.reset()),
    ),
  { functional: true },
);

/** Fails the send when the peer, the room, or the relay is lost. */
export const sendConnectionLost$ = createEffect(
  (signaling = inject(SignalingService)) =>
    signaling.connectionLost$.pipe(map((reason) => SendActions.connectionLost({ reason }))),
  { functional: true },
);

/** Hashes the chosen file and reports progress. */
export const sendHashFile$ = createEffect(
  (actions$ = inject(Actions), hashService = inject(HashService)) =>
    actions$.pipe(
      ofType(SendActions.fileSelected),
      switchMap(({ file }) =>
        concat(
          of(SendActions.hashStarted()),
          hashService.hashFile(file).pipe(
            map(hashActionFor),
            catchError(() => of(SendActions.hashFailed())),
            takeUntil(actions$.pipe(ofType(SendActions.reset, SendActions.disconnect))),
          ),
        ),
      ),
    ),
  { functional: true },
);

/** Hands the finished digest to the receiver once the handshake completes. */
export const sendFileHash$ = createEffect(
  (actions$ = inject(Actions), store = inject(Store), signaling = inject(SignalingService)) =>
    actions$.pipe(
      ofType(SendActions.hashComplete),
      switchMap(({ digest }) =>
        store.select(selectSendStatus).pipe(
          filter(isConnected),
          takeUntil(
            actions$.pipe(
              ofType(SendActions.fileSelected, SendActions.reset, SendActions.disconnect),
            ),
          ),
          take(1),
          tap(() => signaling.sendFileHash(digest)),
        ),
      ),
    ),
  { dispatch: false, functional: true },
);

/** Starts the transfer once both peers confirmed the sas. */
export const sendStartTransfer$ = createEffect(
  (actions$ = inject(Actions), store = inject(Store), transfer = inject(SendTransferService)) =>
    actions$.pipe(
      ofType(SendActions.sasComputed),
      withLatestFrom(store.select(selectSendStatus)),
      switchMap(([, status]) =>
        Match.value(status).pipe(
          Match.tag('SasConfirm', ({ file }) =>
            transfer.send(file).pipe(
              timeTransferEvents(),
              map(transferEventActionFor(sendSink)),
              catchError(() =>
                of(
                  SendActions.transferFailed({
                    error: 'transfer-failed',
                  }),
                ),
              ),
              takeUntil(
                actions$.pipe(
                  ofType(SendActions.fileSelected, SendActions.reset, SendActions.disconnect),
                ),
              ),
            ),
          ),
          Match.orElse(() => EMPTY),
        ),
      ),
    ),
  { functional: true },
);

/** Toast ID reused while the hash is running. */
const HASH_PROGRESS_TOAST_ID = 'file-hash-progress';

/** Shows, updates and clears the file hash toast as the send hash status changes. */
export const sendHashToast$ = createEffect(
  (store = inject(Store), toast = inject(ToastService)) =>
    store.select(selectSendStatus).pipe(
      withLatestFrom(store.select(selectSendFileName)),
      map(([status, fileName]) => ({ hash: hashOf(status), fileName })),
      distinctUntilChanged((previous, current) => previous.hash._tag === current.hash._tag),
      tap(({ hash, fileName }) =>
        Match.value(hash).pipe(
          Match.tag('Hashing', () => {
            toast.custom(HashProgressToastComponent, {
              id: HASH_PROGRESS_TOAST_ID,
              dismissible: false,
              duration: Infinity,
            });
          }),
          Match.tag('Complete', () => {
            // Sonner keeps the custom component on an id update, so dismiss before showing the stock toast.
            toast.dismiss(HASH_PROGRESS_TOAST_ID);
            toast.success('File Ready', {
              description: fileName,
            });
          }),
          Match.tag('Idle', () => {
            toast.dismiss(HASH_PROGRESS_TOAST_ID);
          }),
          Match.exhaustive,
        ),
      ),
    ),
  { functional: true, dispatch: false },
);

/** Every send effect, registered together. */
export const sendEffects = {
  sendRouteToPhase$,
  sendSampling$,
  sendStartSession$,
  sendCloseRoom$,
  sendDisconnect$,
  sendPeerDisconnected$,
  sendConnectionLost$,
  sendHashFile$,
  sendFileHash$,
  sendStartTransfer$,
  sendHashToast$,
};
