import { describe, expect, it } from 'vitest';
import { TransferMetricsActions } from './transfer-metrics.actions';
import { initialTransferMetricsState, transferMetricsFeature } from './transfer-metrics.reducer';

describe('transferMetricsFeature.reducer', () => {
  describe('success', () => {
    it('reports no speed for the first sample after a reset', () => {
      const sampled = transferMetricsFeature.reducer(
        initialTransferMetricsState,
        TransferMetricsActions.sampled({ transferred: 400, total: 1_000, at: 1_000 }),
      );

      const reset = transferMetricsFeature.reducer(sampled, TransferMetricsActions.reset());

      const state = transferMetricsFeature.reducer(
        reset,
        TransferMetricsActions.sampled({ transferred: 900, total: 1_000, at: 2_000 }),
      );

      expect(state.sample).toEqual({
        _tag: 'Sampled',
        transferred: 900,
        total: 1_000,
        at: 2_000,
        speed: 0,
      });
    });

    it('reports bytes moved over the time elapsed between samples', () => {
      const first = transferMetricsFeature.reducer(
        initialTransferMetricsState,
        TransferMetricsActions.sampled({ transferred: 500, total: 1_000, at: 1_000 }),
      );

      const state = transferMetricsFeature.reducer(
        first,
        TransferMetricsActions.sampled({ transferred: 1_500, total: 1_000, at: 2_000 }),
      );

      expect(state.sample).toEqual({
        _tag: 'Sampled',
        transferred: 1_500,
        total: 1_000,
        at: 2_000,
        speed: 1_000,
      });
    });
  });
});
