import { createSelector } from '@ngrx/store';
import type { ChunkMapView } from '@web/core/interfaces/chunk-map-view.interface';
import type { LinkStats } from '@web/core/interfaces/link-stats.interface';
import { chunkMapOf } from '@web/core/utils/chunk-map.util';
import type { SparkSample } from '@web/shared/components/redesign/sparkline/spark-sample.interface';
import { pipe } from 'effect/Function';
import * as Match from 'effect/Match';
import { environment } from '../../../environments/environment';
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

/** Chunk map view of the latest transfer sample. */
export const selectChunkMap = createSelector(
  transferMetricsFeature.selectSample,
  transferMetricsFeature.selectHistory,
  selectLinkStats,
  (sample, history, link): ChunkMapView =>
    pipe(
      Match.value(sample),
      Match.when({ _tag: 'Idle' }, () =>
        chunkMapOf({
          total: 0,
          fallbackTotal: 0,
          transferred: 0,
          bufferedBytes: 0,
          chunkBytes: environment.transfer.chunkSize,
          history: [],
        }),
      ),
      Match.when({ _tag: 'Sampled' }, ({ total, transferred }) =>
        chunkMapOf({
          total,
          fallbackTotal: 0,
          transferred,
          bufferedBytes: link?.bufferedBytes ?? 0,
          chunkBytes: environment.transfer.chunkSize,
          history,
        }),
      ),
      Match.exhaustive,
    ),
);
