import { TestBed } from '@angular/core/testing';
import { type Action, createFeature, createReducer, Store } from '@ngrx/store';
import { TransferMetricsActions } from '@web/store/transfer-metrics/transfer-metrics.actions';
import { Subject } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { environment } from '../../../environments/environment';
import {
  createTransferSamplingEffect,
  type TransferProgressSample,
} from './transfer-sampling.effect';

/** Status the sampling effect reads in these tests. */
interface TestStatus {
  /** Bytes a transfer reports, or undefined outside a running transfer. */
  readonly progress: TransferProgressSample | undefined;
}

/** Selector the sampling effect reads in these tests. */
const testFeature = createFeature({
  name: 'testTransfer',
  reducer: createReducer<{ readonly status: TestStatus }>({ status: { progress: undefined } }),
});

describe('createTransferSamplingEffect', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('success', () => {
    it('resets when a transfer starts then stamps throttled samples with the clock', () => {
      const status$ = new Subject<TestStatus>();
      TestBed.configureTestingModule({
        providers: [{ provide: Store, useValue: { select: () => status$ } }],
      });
      const emitted: Action[] = [];

      vi.setSystemTime(1_000);
      TestBed.runInInjectionContext(
        createTransferSamplingEffect({
          selectStatus: testFeature.selectStatus,
          progressOf: ({ progress }) => progress,
        }),
      ).subscribe((action) => emitted.push(action));

      status$.next({ progress: { transferred: 0, total: 100 } });
      vi.advanceTimersByTime(environment.ui.sampleInterval / 2);
      status$.next({ progress: { transferred: 50, total: 100 } });
      vi.advanceTimersByTime(environment.ui.sampleInterval / 2);
      status$.complete();

      expect(emitted).toEqual([
        TransferMetricsActions.reset(),
        TransferMetricsActions.sampled({ transferred: 0, total: 100, at: 1_000 }),
        TransferMetricsActions.sampled({ transferred: 50, total: 100, at: 2_000 }),
      ]);
    });
  });
});
