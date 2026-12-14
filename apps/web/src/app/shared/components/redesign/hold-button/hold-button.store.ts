import { computed } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';

/** Phases of a press-and-hold button. */
type HoldPhase = 'idle' | 'holding';

/** Component-level state for the hold button; provided by the component, discarded with it. */
export const HoldButtonStore = signalStore(
  withState({ phase: 'idle' as HoldPhase }),
  withComputed(({ phase }) => ({
    /** Whether a hold is in progress. */
    holding: computed(() => phase() === 'holding'),
  })),
  withMethods((store) => ({
    /** Starts the hold fill. */
    begin(): void {
      patchState(store, { phase: 'holding' });
    },
    /** Ends the hold fill after a release or completion. */
    release(): void {
      patchState(store, { phase: 'idle' });
    },
  })),
);
