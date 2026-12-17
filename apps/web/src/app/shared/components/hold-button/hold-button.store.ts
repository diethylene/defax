import { computed } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';

/** Phases of a press-and-hold button. */
type HoldPhase = 'idle' | 'holding' | 'complete';

/** Phase reached after a start, leaving the success state untouched. */
const BEGIN_PHASE = {
  idle: 'holding',
  holding: 'holding',
  complete: 'complete',
} satisfies Record<HoldPhase, HoldPhase>;

/** Phase reached after a hold completes, leaving non-holding phases untouched. */
const COMPLETE_PHASE = {
  idle: 'idle',
  holding: 'complete',
  complete: 'complete',
} satisfies Record<HoldPhase, HoldPhase>;

/** Phase reached after a release, keeping the success state until it expires. */
const RELEASE_PHASE = {
  idle: 'idle',
  holding: 'idle',
  complete: 'complete',
} satisfies Record<HoldPhase, HoldPhase>;

/** Phase reached after the success state expires. */
const RESET_PHASE = {
  idle: 'idle',
  holding: 'holding',
  complete: 'idle',
} satisfies Record<HoldPhase, HoldPhase>;

/** Component-level state for the hold button; provided by the component, discarded with it. */
export const HoldButtonStore = signalStore(
  withState({ phase: 'idle' as HoldPhase }),
  withComputed(({ phase }) => ({
    /** Whether a hold is in progress. */
    holding: computed(() => phase() === 'holding'),
    /** Whether the success state is showing. */
    completed: computed(() => phase() === 'complete'),
  })),
  withMethods((store) => ({
    /** Starts the hold fill, ignoring starts while the success state shows. */
    begin(): void {
      patchState(store, { phase: BEGIN_PHASE[store.phase()] });
    },
    /** Marks a completed hold as showing its success state. */
    complete(): void {
      patchState(store, { phase: COMPLETE_PHASE[store.phase()] });
    },
    /** Ends the hold fill on release without cutting the success state short. */
    release(): void {
      patchState(store, { phase: RELEASE_PHASE[store.phase()] });
    },
    /** Returns the success state to idle when it expires. */
    reset(): void {
      patchState(store, { phase: RESET_PHASE[store.phase()] });
    },
  })),
);
