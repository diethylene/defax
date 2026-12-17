import { describe, expect, it } from 'vitest';
import { ConnectivityActions } from './connectivity.actions';
import {
  type ConnectivityState,
  connectivityFeature,
  initialConnectivityState,
} from './connectivity.reducer';

/** Clock reading the fixtures treat as the last completed check. */
const CHECKED_AT = 1_000;

/**
 * Applies a list of actions onto a starting connectivity state.
 * @param state State to start from.
 * @param actions Actions to apply in order.
 * @returns The resulting state.
 */
const reduce = (
  state: ConnectivityState,
  ...actions: Parameters<typeof connectivityFeature.reducer>[1][]
): ConnectivityState => actions.reduce(connectivityFeature.reducer, state);

const checked: ConnectivityState = reduce(
  initialConnectivityState,
  ConnectivityActions.checkSucceeded({
    readiness: { _tag: 'DirectPossible' },
    checkedAt: CHECKED_AT,
  }),
);

describe('connectivityFeature.reducer', () => {
  describe('success', () => {
    it('starts checking with no check time', () => {
      expect(initialConnectivityState).toEqual({
        readiness: { _tag: 'Checking' },
        checkedAt: undefined,
        signaling: { _tag: 'Measuring' },
      });
    });

    it('stores the readiness a check succeeded carries', () => {
      const next = reduce(
        initialConnectivityState,
        ConnectivityActions.checkSucceeded({
          readiness: { _tag: 'RelayRequired' },
          checkedAt: CHECKED_AT,
        }),
      );

      expect(next.readiness).toEqual({ _tag: 'RelayRequired' });
    });

    it('stores the check time a check succeeded carries', () => {
      const next = reduce(
        initialConnectivityState,
        ConnectivityActions.checkSucceeded({
          readiness: { _tag: 'DirectPossible' },
          checkedAt: CHECKED_AT,
        }),
      );

      expect(next.checkedAt).toBe(CHECKED_AT);
    });

    it('returns to checking on check', () => {
      const next = reduce(checked, ConnectivityActions.check());

      expect(next.readiness).toEqual({ _tag: 'Checking' });
    });
  });

  describe('invariants', () => {
    it('keeps the previous check time while rechecking', () => {
      const next = reduce(checked, ConnectivityActions.check());

      expect(next.checkedAt).toBe(CHECKED_AT);
    });

    it('keeps the state for an unrelated action', () => {
      const next = connectivityFeature.reducer(initialConnectivityState, {
        type: 'unrelated',
      });

      expect(next).toEqual(initialConnectivityState);
    });
  });
});
