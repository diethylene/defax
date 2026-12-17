import { createFeature, createReducer, on } from '@ngrx/store';
import * as Match from 'effect/Match';
import type { SpeedSample } from './speed-sample.interface';
import { TransferMetricsActions } from './transfer-metrics.actions';

/** Metrics of the running transfer: the last sample, its history, and the link. */
export interface TransferMetricsState {
  /** Latest sample, or Idle before a transfer reports its first byte. */
  readonly sample:
    | { readonly _tag: 'Idle' }
    | {
        readonly _tag: 'Sampled';
        /** Bytes moved when the sample was taken. */
        readonly transferred: number;
        /** Total bytes in the file when the sample was taken. */
        readonly total: number;
        /** Clock reading of the sample, in epoch milliseconds. */
        readonly at: number;
        /** Bytes per second since the sample before it. */
        readonly speed: number;
      };
  /** Every progress sample of the current transfer. */
  readonly history: readonly SpeedSample[];
  /** Latest link stats, or Unsampled before the first link sample. */
  readonly link:
    | { readonly _tag: 'Unsampled' }
    | {
        readonly _tag: 'Sampled';
        /** Round-trip time of the chosen pair in milliseconds, when reported. */
        readonly rttMs: number | undefined;
        /** Bytes queued in the data channel's send buffer. */
        readonly bufferedBytes: number;
        /** Clock reading of the link sample, in epoch milliseconds. */
        readonly at: number;
      };
}

/** Metrics before a transfer reports its first byte. */
export const initialTransferMetricsState: TransferMetricsState = {
  sample: { _tag: 'Idle' },
  history: [],
  link: { _tag: 'Unsampled' },
};

/**
 * Derives the speed between the last sample and this one.
 * @param last Sample the transfer reported before this one.
 * @param transferred Bytes moved at this sample.
 * @param at Clock reading of this sample, in epoch milliseconds.
 * @returns Bytes per second, or 0 when no time has passed.
 */
const speedSince = (
  last: Extract<TransferMetricsState['sample'], { readonly _tag: 'Sampled' }>,
  transferred: number,
  at: number,
): number => {
  const elapsed = at - last.at;
  return elapsed > 0 ? ((transferred - last.transferred) / elapsed) * 1000 : 0;
};

/**
 * Records a sample, its speed, and the same entry in the history.
 * @param state Metrics before the sample.
 * @param transferred Bytes moved at this sample.
 * @param total Total bytes in the file at this sample.
 * @param at Clock reading of this sample, in epoch milliseconds.
 * @returns Metrics holding the new sample and history.
 */
const withSample = (
  state: TransferMetricsState,
  transferred: number,
  total: number,
  at: number,
): TransferMetricsState => {
  const speed = Match.value(state.sample).pipe(
    Match.when({ _tag: 'Idle' }, () => 0),
    Match.when({ _tag: 'Sampled' }, (last) => speedSince(last, transferred, at)),
    Match.exhaustive,
  );
  return {
    ...state,
    sample: {
      _tag: 'Sampled',
      transferred,
      total,
      at,
      speed,
    },
    history: [...state.history, { at, transferred, speed }],
  };
};

/** The transfer metrics feature: reducer plus generated selectors. */
export const transferMetricsFeature = createFeature({
  name: 'transferMetrics',
  reducer: createReducer(
    initialTransferMetricsState,
    on(TransferMetricsActions.sampled, (state, { transferred, total, at }) =>
      withSample(state, transferred, total, at),
    ),
    on(
      TransferMetricsActions.linkSampled,
      (state, { rttMs, bufferedBytes, at }): TransferMetricsState => ({
        ...state,
        link: { _tag: 'Sampled', rttMs, bufferedBytes, at },
      }),
    ),
    on(TransferMetricsActions.reset, () => initialTransferMetricsState),
  ),
});
