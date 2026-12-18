import { inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { type Action, Store } from '@ngrx/store';
import { createRouteToPhaseEffect } from '@web/core/effects/route-to-phase.effect';
import { createTransferSamplingEffect } from '@web/core/effects/transfer-sampling.effect';
import { IdentityService } from '@web/core/services/identity.service';
import { ReceiveTransferService } from '@web/core/services/receive-transfer.service';
import { SignalingService } from '@web/core/services/signaling.service';
import {
  type TransferEventActionSink,
  transferEventActionFor,
} from '@web/core/utils/transfer-event-action.util';
import { timeTransferEvents } from '@web/core/utils/transfer-event-time.util';
import { ToastService } from '@web/shared/services/toast.service';
import * as Match from 'effect/Match';
import {
  catchError,
  filter,
  map,
  type Observable,
  of,
  switchMap,
  takeUntil,
  tap,
  withLatestFrom,
} from 'rxjs';
import { ReceiveActions } from './receive.actions';
import { receiveFeature } from './receive.reducer';
import type { ReceivePhase } from './receive-phase.type';
import { phaseForStatus, routeForPhase } from './receive-phase.util';
import { activeOf, type ReceiveStatus } from './receive-transitions';

/** Receive actions each transfer event becomes. */
const receiveSink: TransferEventActionSink = {
  started: (total) => ReceiveActions.transferStarted({ total }),
  connected: () => ReceiveActions.transferConnected(),
  route: (route) => ReceiveActions.transferRouted({ route }),
  progress: (received) => ReceiveActions.transferProgress({ received }),
  complete: () => ReceiveActions.transferComplete(),
  verified: (elapsed) => ReceiveActions.transferVerified({ elapsed }),
  failed: (error) => ReceiveActions.transferFailed({ error }),
};

/**
 * Hands a transferring status to the transfer service until it settles.
 * @param transfer Service moving the bytes.
 * @param actions$ Store actions, used to cancel the transfer.
 * @param status Current receive status.
 * @returns Actions describing the transfer.
 */
const receiveEvents = (
  transfer: ReceiveTransferService,
  actions$: Observable<Action>,
  status: ReceiveStatus,
): Observable<Action> =>
  Match.value(status).pipe(
    Match.when({ _tag: 'Transferring' }, (active) =>
      transfer.receive({ metadata: active.file, digest: active.digest }).pipe(
        timeTransferEvents(),
        map(transferEventActionFor(receiveSink)),
        catchError(() => of(ReceiveActions.transferFailed({ error: 'transfer-failed' }))),
        takeUntil(
          actions$.pipe(
            ofType(ReceiveActions.codeEntered, ReceiveActions.reset, ReceiveActions.disconnect),
          ),
        ),
      ),
    ),
    Match.orElse(() => of(ReceiveActions.transferFailed({ error: 'missing-metadata' }))),
  );

/** Navigates to the route that shows the current status. */
export const routeToPhase$ = createRouteToPhaseEffect<ReceiveStatus, ReceivePhase>({
  selectStatus: receiveFeature.selectStatus,
  phaseForStatus,
  routeForPhase,
  flowRoot: routeForPhase('idle'),
});

/** Connects to the sender once a code is entered. */
export const connect$ = createEffect(
  (
    actions$ = inject(Actions),
    signaling = inject(SignalingService),
    identity = inject(IdentityService),
  ) =>
    actions$.pipe(
      ofType(ReceiveActions.codeEntered),
      switchMap(({ code }) =>
        signaling.connectAsResponder(code, identity.detect()).pipe(
          map(({ sas, peerIdentity, fileInfo }) =>
            ReceiveActions.sasComputed({ sas, peerIdentity, file: fileInfo ?? undefined }),
          ),
          catchError(() => of(ReceiveActions.handshakeFailed())),
        ),
      ),
    ),
  { functional: true },
);

/** Closes the room when the receive is reset. */
export const closeRoom$ = createEffect(
  (actions$ = inject(Actions), signaling = inject(SignalingService)) =>
    actions$.pipe(
      ofType(ReceiveActions.reset),
      tap(() => signaling.close()),
    ),
  { functional: true, dispatch: false },
);

/** Disconnects from signaling when the receive is abandoned. */
export const disconnect$ = createEffect(
  (actions$ = inject(Actions), signaling = inject(SignalingService)) =>
    actions$.pipe(
      ofType(ReceiveActions.disconnect),
      tap(() => signaling.disconnect()),
    ),
  { functional: true, dispatch: false },
);

/** Resets the receive when the sender cancels. */
export const peerDisconnected$ = createEffect(
  (signaling = inject(SignalingService), toast = inject(ToastService)) =>
    signaling.peerDisconnected$.pipe(
      filter((notice) => notice.cancelledBy === 'sender'),
      tap(() => toast.warning('The sender canceled the transfer.')),
      map(() => ReceiveActions.reset()),
    ),
  { functional: true },
);

/** Fails the receive when the peer, the room, or the relay is lost. */
export const connectionLost$ = createEffect(
  (signaling = inject(SignalingService)) =>
    signaling.connectionLost$.pipe(map((reason) => ReceiveActions.connectionLost({ reason }))),
  { functional: true },
);

/** Records the digest the sender announced. */
export const fileHash$ = createEffect(
  (signaling = inject(SignalingService)) =>
    signaling.peerFileHash$.pipe(map((digest) => ReceiveActions.digestReceived({ digest }))),
  { functional: true },
);

/** Starts receiving once the user accepts. */
export const startTransfer$ = createEffect(
  (actions$ = inject(Actions), store = inject(Store), transfer = inject(ReceiveTransferService)) =>
    actions$.pipe(
      ofType(ReceiveActions.accepted),
      withLatestFrom(store.select(receiveFeature.selectStatus)),
      switchMap(([, status]) => receiveEvents(transfer, actions$, status)),
    ),
  { functional: true },
);

/** Samples the receive speed so the progress view can show it. */
export const sampling$ = createTransferSamplingEffect<ReceiveStatus>({
  selectStatus: receiveFeature.selectStatus,
  progressOf: (status) => {
    const progress = activeOf(status)?.progress;
    return progress === undefined
      ? undefined
      : { transferred: progress.received, total: progress.total };
  },
});

/** Every receive effect, registered together by the receive route. */
export const receiveEffects = {
  routeToPhase: routeToPhase$,
  connect: connect$,
  closeRoom: closeRoom$,
  disconnect: disconnect$,
  peerDisconnected: peerDisconnected$,
  connectionLost: connectionLost$,
  fileHash: fileHash$,
  startTransfer: startTransfer$,
  sampling: sampling$,
};
