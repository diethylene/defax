import { createSelector, type MemoizedSelector } from '@ngrx/store';
import type { NetworkView } from '@web/core/interfaces/network-view.interface';
import type { PreflightView } from '@web/core/interfaces/preflight-view.interface';
import type { SignalingBadgeView } from '@web/core/interfaces/signaling-badge-view.interface';
import type { TransferRoute } from '@web/core/interfaces/transfer.interface';
import type { KeyValueItem } from '@web/shared/components/redesign/key-value-list/key-value-item.interface';
import type { StatusTone } from '@web/shared/types/status-tone.type';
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

/** Heading and subheading shown for each readiness state. */
const relayHelpCopy = {
  Checking: {
    heading: 'Checking your network',
    subheading: 'Testing whether a direct connection is possible.',
  },
  DirectPossible: {
    heading: 'Your connection can go direct',
    subheading:
      'Your network should allow a direct connection, so transfers go straight between devices.',
  },
  RelayRequired: {
    heading: 'Your connection may need a relay',
    subheading:
      'Your network appears to block direct connections, so transfers may pass through a relay server.',
  },
  Offline: {
    heading: "You're offline",
    subheading: "Can't reach the connection service. Check your internet.",
  },
} satisfies Record<Readiness['_tag'], { readonly heading: string; readonly subheading: string }>;

/** Badge tone and label shown for each readiness state. */
const NETWORK_BADGE_BY_READINESS = {
  Checking: { tone: 'muted', badge: 'Checking' },
  DirectPossible: { tone: 'success', badge: 'Direct Possible' },
  RelayRequired: { tone: 'warning', badge: 'Relay Required' },
  Offline: { tone: 'destructive', badge: 'Offline' },
} as const satisfies Record<
  Readiness['_tag'],
  { readonly tone: StatusTone; readonly badge: string }
>;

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

/**
 * Builds the key/value rows shared by the Preflight and Your Network cards.
 * @param readiness Readiness state of the self-check.
 * @param signaling Latest signaling latency measurement.
 * @returns Shared rows in display order, ending with the signaling row.
 */
const preflightRows = (
  readiness: Readiness,
  signaling: SignalingLatency,
): readonly KeyValueItem[] => [
  ...PREFLIGHT_BY_READINESS[readiness._tag].rows,
  signalingRow(signaling),
];

/** Preflight rows and passing count for the current connectivity check. */
export const selectPreflight: MemoizedSelector<object, PreflightView> = createSelector(
  connectivityFeature.selectReadiness,
  selectSignalingLatency,
  (readiness, signaling): PreflightView => {
    const view = PREFLIGHT_BY_READINESS[readiness._tag];
    return {
      rows: preflightRows(readiness, signaling),
      passed: view.passed + SIGNALING_PASSED[signaling._tag],
      total: PREFLIGHT_TOTAL,
    };
  },
);

/** Your Network card view for the current readiness and self-check time. */
export const selectNetworkView: MemoizedSelector<object, NetworkView> = createSelector(
  connectivityFeature.selectReadiness,
  selectSignalingLatency,
  connectivityFeature.selectCheckedAt,
  (readiness, signaling, checkedAt): NetworkView => {
    const badge = NETWORK_BADGE_BY_READINESS[readiness._tag];
    const copy = relayHelpCopy[readiness._tag];
    return {
      tone: badge.tone,
      badge: badge.badge,
      heading: copy.heading,
      subheading: copy.subheading,
      rows: preflightRows(readiness, signaling),
      checkedAt,
    };
  },
);
