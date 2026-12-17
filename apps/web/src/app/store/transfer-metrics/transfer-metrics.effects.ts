import { inject } from '@angular/core';
import { createEffect } from '@ngrx/effects';
import { LinkStatsService } from '@web/core/services/link-stats.service';
import { map, timestamp } from 'rxjs';
import { TransferMetricsActions } from './transfer-metrics.actions';

/**
 * Dispatches a link sample for every sampled link stat.
 * @param linkStats Service exposing the sampled link stats.
 * @returns Observable emitting a link sampled action per sample.
 */
export const linkStats$ = createEffect(
  (linkStats = inject(LinkStatsService)) =>
    linkStats.stats$.pipe(
      timestamp(),
      map(({ value: { rttMs, bufferedBytes }, timestamp: at }) =>
        TransferMetricsActions.linkSampled({ rttMs, bufferedBytes, at }),
      ),
    ),
  { functional: true },
);
