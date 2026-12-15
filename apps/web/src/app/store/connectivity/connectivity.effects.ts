import { inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { pipe } from 'effect/Function';
import * as Result from 'effect/Result';
import { filter, fromEvent, interval, map, merge, switchMap, timestamp } from 'rxjs';
import { environment } from '../../../environments/environment';
import { HealthApiService } from '../../core/api/health-api.service';
import { ConnectivityProbeService } from '../../core/services/connectivity-probe.service';
import { withElapsed } from '../../shared/utils/with-elapsed.util';
import { ReceiveActions } from '../receive/receive.actions';
import { SendActions } from '../send/send.actions';
import { ConnectivityActions } from './connectivity.actions';

/** Runs the network probe whenever a check is requested. */
export const startCheck$ = createEffect(
  (actions$ = inject(Actions), probe = inject(ConnectivityProbeService)) =>
    actions$.pipe(
      ofType(ConnectivityActions.check),
      switchMap(() =>
        probe.check().pipe(
          timestamp(),
          map(({ value: readiness, timestamp: checkedAt }) =>
            ConnectivityActions.checkSucceeded({ readiness, checkedAt }),
          ),
        ),
      ),
    ),
  { functional: true },
);

/** Times a health check whenever a check is requested or the poll interval fires. */
export const measureSignaling$ = createEffect(
  (actions$ = inject(Actions), health = inject(HealthApiService)) =>
    merge(
      actions$.pipe(ofType(ConnectivityActions.check)),
      interval(environment.ui.signalingLatencyInterval),
    ).pipe(
      switchMap(() =>
        health.getHealth(environment.apiBaseUrl).pipe(
          withElapsed(() => performance.now()),
          timestamp(),
          map(({ value: elapsed, timestamp: measuredAt }) =>
            pipe(
              elapsed.value,
              Result.match({
                onSuccess: () =>
                  ConnectivityActions.signalingMeasured({
                    latencyMs: Math.round(elapsed.elapsedMs),
                    measuredAt,
                  }),
                onFailure: () => ConnectivityActions.signalingUnreachable({ measuredAt }),
              }),
            ),
          ),
        ),
      ),
    ),
  { functional: true },
);

/** Requests a check when the browser reconnects or the tab becomes visible. */
export const recheck$ = createEffect(
  () =>
    merge(
      fromEvent(window, 'online'),
      fromEvent(document, 'visibilitychange').pipe(
        filter(() => document.visibilityState === 'visible'),
      ),
    ).pipe(map(() => ConnectivityActions.check())),
  { functional: true },
);

/** Tracks the route of the active transfer and clears it when the transfer ends. */
export const liveRoute$ = createEffect(
  (actions$ = inject(Actions)) =>
    merge(
      actions$.pipe(
        ofType(SendActions.transferRouted, ReceiveActions.transferRouted),
        map(({ route }) => ConnectivityActions.routeChanged({ route })),
      ),
      actions$.pipe(
        ofType(
          SendActions.transferComplete,
          SendActions.transferFailed,
          SendActions.reset,
          SendActions.disconnect,
          ReceiveActions.transferComplete,
          ReceiveActions.transferFailed,
          ReceiveActions.reset,
          ReceiveActions.disconnect,
        ),
        map(() => ConnectivityActions.routeCleared()),
      ),
    ),
  { functional: true },
);
