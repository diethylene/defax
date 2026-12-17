import { createFeature, createReducer, on } from '@ngrx/store';
import { ConnectivityActions } from './connectivity.actions';
import type { Readiness } from './connectivity-status.type';
import type { SignalingLatency } from './signaling-latency.type';

/** Connectivity slice of the global store. */
export interface ConnectivityState {
  /** Self-check state shown while no transfer is active. */
  readonly readiness: Readiness;
  /** When the last check finished, in milliseconds since the epoch. */
  readonly checkedAt: number | undefined;
  /** Latest signaling latency measurement. */
  readonly signaling: SignalingLatency;
}

/** Slice state before the first check completes. */
export const initialConnectivityState: ConnectivityState = {
  readiness: { _tag: 'Checking' },
  checkedAt: undefined,
  signaling: { _tag: 'Measuring' },
};

/** The connectivity feature: reducer plus generated selectors. */
export const connectivityFeature = createFeature({
  name: 'connectivity',
  reducer: createReducer(
    initialConnectivityState,
    on(
      ConnectivityActions.check,
      (state): ConnectivityState => ({ ...state, readiness: { _tag: 'Checking' } }),
    ),
    on(
      ConnectivityActions.checkSucceeded,
      (state, { readiness, checkedAt }): ConnectivityState => ({ ...state, readiness, checkedAt }),
    ),
    on(
      ConnectivityActions.signalingMeasured,
      (state, { latencyMs, measuredAt }): ConnectivityState => ({
        ...state,
        signaling: { _tag: 'Measured', latencyMs, measuredAt },
      }),
    ),
    on(
      ConnectivityActions.signalingUnreachable,
      (state, { measuredAt }): ConnectivityState => ({
        ...state,
        signaling: { _tag: 'Unreachable', measuredAt },
      }),
    ),
  ),
});
