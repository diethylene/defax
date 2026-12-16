import { createSelector, type MemoizedSelector } from '@ngrx/store';
import type { PreflightView } from '@web/core/interfaces/preflight-view.interface';
import type { SignalingBadgeView } from '@web/core/interfaces/signaling-badge-view.interface';
import type { TransferRoute } from '@web/core/interfaces/transfer.interface';
import type { KeyValueItem } from '@web/shared/components/redesign/key-value-list/key-value-item.interface';
import { pipe } from 'effect/Function';
import * as Match from 'effect/Match';
import * as Option from 'effect/Option';
import { connectivityFeature } from './connectivity.reducer';
import type { ConnectivityStatus, Readiness } from './connectivity-status.type';
import type { SignalingLatency } from './signaling-latency.type';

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

/** Number of rows in the Preflight card. */
const PREFLIGHT_TOTAL = 4;

/** Preflight rows and passing count for each readiness state. */
const PREFLIGHT_BY_READINESS = {
  Checking: {
    rows: [
      { label: 'Data Channel', value: 'Checking', tone: 'muted' },
      { label: 'Direct Route', value: 'Checking', tone: 'muted' },
      { label: 'Relay', value: 'Checking', tone: 'muted' },
    ],
    passed: 0,
  },
  DirectPossible: {
    rows: [
      { label: 'Data Channel', value: 'WebRTC', check: true },
      { label: 'Direct Route', value: 'Available', check: true },
      { label: 'Relay', value: 'Standby' },
    ],
    passed: 3,
  },
  RelayRequired: {
    rows: [
      { label: 'Data Channel', value: 'WebRTC', check: true },
      { label: 'Direct Route', value: 'Unlikely', tone: 'warning' },
      { label: 'Relay', value: 'Likely', tone: 'warning' },
    ],
    passed: 2,
  },
  Offline: {
    rows: [
      { label: 'Data Channel', value: 'Unavailable', tone: 'destructive' },
      { label: 'Direct Route', value: 'Unavailable', tone: 'destructive' },
      { label: 'Relay', value: 'Unavailable', tone: 'destructive' },
    ],
    passed: 0,
  },
} as const satisfies Record<
  Readiness['_tag'],
  { readonly rows: readonly KeyValueItem[]; readonly passed: number }
>;

/**
 * Builds the signaling row for a latency state.
 * @param signaling Latest signaling latency measurement.
 * @returns Row showing measuring, measured latency, or offline.
 */
const signalingRow = (signaling: SignalingLatency): KeyValueItem =>
  Match.value(signaling).pipe(
    Match.tag(
      'Measuring',
      (): KeyValueItem => ({
        label: 'Signaling',
        value: '-- ms',
        tone: 'muted',
      }),
    ),
    Match.tag(
      'Measured',
      ({ latencyMs }): KeyValueItem => ({
        label: 'Signaling',
        value: `${Math.round(latencyMs)} ms`,
        check: true,
      }),
    ),
    Match.tag(
      'Unreachable',
      (): KeyValueItem => ({
        label: 'Signaling',
        value: 'Offline',
        tone: 'destructive',
      }),
    ),
    Match.exhaustive,
  );

/** Passing contribution of each signaling latency state. */
const SIGNALING_PASSED = {
  Measuring: 0,
  Measured: 1,
  Unreachable: 0,
} satisfies Record<SignalingLatency['_tag'], number>;

/** Preflight rows and passing count for the current connectivity check. */
export const selectPreflight: MemoizedSelector<object, PreflightView> = createSelector(
  connectivityFeature.selectReadiness,
  selectSignalingLatency,
  (readiness, signaling): PreflightView => {
    const view = PREFLIGHT_BY_READINESS[readiness._tag];
    return {
      rows: [...view.rows, signalingRow(signaling)],
      passed: view.passed + SIGNALING_PASSED[signaling._tag],
      total: PREFLIGHT_TOTAL,
    };
  },
);
