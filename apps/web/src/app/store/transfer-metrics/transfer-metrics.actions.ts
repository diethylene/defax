import { createActionGroup, emptyProps, props } from '@ngrx/store';

/** Everything that can happen to the transfer metrics slice. */
export const TransferMetricsActions = createActionGroup({
  source: 'Transfer Metrics',
  events: {
    Sampled: props<{
      readonly transferred: number;
      readonly total: number;
      readonly at: number;
    }>(),
    'Link Sampled': props<{
      readonly rttMs: number | undefined;
      readonly bufferedBytes: number;
      readonly at: number;
    }>(),
    Reset: emptyProps(),
  },
});
