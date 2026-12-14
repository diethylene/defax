import { inject } from '@angular/core';
import { createEffect } from '@ngrx/effects';
import { type Selector, Store } from '@ngrx/store';
import { TransferMetricsActions } from '@web/store/transfer-metrics/transfer-metrics.actions';
import { distinctUntilChanged, filter, map, merge, throttleTime } from 'rxjs';
import { environment } from '../../../environments/environment';

/** Bytes one transfer status reports while it runs. */
export interface TransferProgressSample {
  /** Bytes moved so far. */
  readonly transferred: number;
  /** Total bytes in the file. */
  readonly total: number;
}

/** Everything one transfer slice gives its sampling effect. */
export interface TransferSamplingConfig<TStatus> {
  /** Reads the current transfer status from the store. */
  readonly selectStatus: Selector<object, TStatus>;
  /** Reads the bytes a status reports, or undefined outside a running transfer. */
  readonly progressOf: (status: TStatus) => TransferProgressSample | undefined;
}

/**
 * Tells a reported progress apart from its absence.
 * @param progress Bytes a status reports, or undefined outside a running transfer.
 * @returns Whether a transfer is reporting progress.
 */
const isProgress = (
  progress: TransferProgressSample | undefined,
): progress is TransferProgressSample => progress !== undefined;

/**
 * Builds the effect that resets and samples the transfer speed.
 * @param config Slice-specific status and progress wiring.
 * @returns Functional effect dispatching a reset then throttled samples.
 */
export const createTransferSamplingEffect = <TStatus>(config: TransferSamplingConfig<TStatus>) =>
  createEffect(
    (store = inject(Store)) => {
      const progress$ = store.select(config.selectStatus).pipe(map(config.progressOf));

      const resets$ = progress$.pipe(
        map(isProgress),
        distinctUntilChanged(),
        filter((running) => running),
        map(() => TransferMetricsActions.reset()),
      );

      const samples$ = progress$.pipe(
        filter(isProgress),
        throttleTime(environment.ui.sampleInterval, undefined, {
          leading: true,
          trailing: true,
        }),
        map(({ transferred, total }) =>
          TransferMetricsActions.sampled({ transferred, total, at: Date.now() }),
        ),
      );

      return merge(resets$, samples$);
    },
    { functional: true },
  );
