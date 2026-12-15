import { createSelector } from '@ngrx/store';
import type { SignalingBadgeView } from '@web/core/interfaces/signaling-badge-view.interface';
import type { TransferRoute } from '@web/core/interfaces/transfer.interface';
import { pipe } from 'effect/Function';
import * as Match from 'effect/Match';
import * as Option from 'effect/Option';
import { connectivityFeature } from './connectivity.reducer';
import type { ConnectivityStatus } from './connectivity-status.type';

/** Status shown for each live transfer route. */
export const statusForRoute = {
  direct: { _tag: 'Direct' },
  relay: { _tag: 'Relay' },
} as const satisfies Record<TransferRoute, ConnectivityStatus>;

/** Status of the connectivity slice: the live route when set, else the readiness. */
export const selectStatus = createSelector(
  connectivityFeature.selectReadiness,
  connectivityFeature.selectLiveRoute,
  (readiness, liveRoute): ConnectivityStatus =>
    pipe(
      Option.fromUndefinedOr(liveRoute),
      Option.map((route) => statusForRoute[route]),
      Option.getOrElse((): ConnectivityStatus => readiness),
    ),
);

/** Whether the self-check found that a transfer needs a relay. */
export const selectNeedsRelay = createSelector(
  connectivityFeature.selectReadiness,
  (readiness): boolean => readiness._tag === 'RelayRequired',
);

/** Latest signaling latency measurement. */
export const selectSignalingLatency = connectivityFeature.selectSignaling;

/** Header badge view derived from the latest signaling latency measurement. */
export const selectSignalingBadge = createSelector(
  selectSignalingLatency,
  (latency): SignalingBadgeView =>
    Match.value(latency).pipe(
      Match.when(
        { _tag: 'Measuring' },
        (): SignalingBadgeView => ({
          tone: 'muted',
          pulse: true,
          label: 'Signaling -- ms',
        }),
      ),
      Match.when(
        { _tag: 'Measured' },
        ({ latencyMs }): SignalingBadgeView => ({
          tone: 'success',
          pulse: false,
          label: `Signaling ${Math.round(latencyMs)} ms`,
        }),
      ),
      Match.when(
        { _tag: 'Unreachable' },
        (): SignalingBadgeView => ({
          tone: 'destructive',
          pulse: false,
          label: 'Signaling Offline',
        }),
      ),
      Match.exhaustive,
    ),
);
