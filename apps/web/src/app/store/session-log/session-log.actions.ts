import { createActionGroup, emptyProps, props } from '@ngrx/store';
import type { SessionEvent } from '@web/core/types/session-event.type';

/** Everything that can happen to the session log slice. */
export const SessionLogActions = createActionGroup({
  source: 'Session Log',
  events: {
    Recorded: props<{ readonly event: SessionEvent; readonly at: number }>(),
    Cleared: emptyProps(),
  },
});
