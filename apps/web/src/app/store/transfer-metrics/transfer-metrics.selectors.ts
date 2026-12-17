import { createSelector } from '@ngrx/store';
import type { LinkStats } from '@web/core/interfaces/link-stats.interface';
import type { SparkSample } from '@web/shared/components/redesign/sparkline/spark-sample.interface';
import { pipe } from 'effect/Function';
import * as Match from 'effect/Match';
import { transferMetricsFeature } from './transfer-metrics.reducer';

/** Maximum number of speed samples the sparkline shows. */
const SPEED_HISTORY_LIMIT = 60;

/** Points of the latest transfer speed samples, in order. */
export const selectSpeedHistory = createSelector(
  transferMetricsFeature.selectHistory,
  (history): readonly SparkSample[] =>
    history
      .slice(-SPEED_HISTORY_LIMIT)
      .map((sample, index): SparkSample => ({ index, value: sample.speed })),
);

/** Latest link stats, or undefined before the first link sample. */
export const selectLinkStats = createSelector(
  transferMetricsFeature.selectLink,
  (link): LinkStats | undefined =>
    pipe(
      Match.value(link),
      Match.when({ _tag: 'Unsampled' }, () => undefined),
      Match.when(
        { _tag: 'Sampled' },
        ({ rttMs, bufferedBytes }): LinkStats => ({
          rttMs,
          bufferedBytes,
        }),
      ),
      Match.exhaustive,
    ),
);
