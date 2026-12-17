import { createFeature, createReducer, on } from '@ngrx/store';
import { ReceiveActions } from '../receive/receive.actions';
import { SendActions } from '../send/send.actions';
import { SessionLogActions } from './session-log.actions';
import type { SessionLogEntry } from './session-log-entry.interface';

/** Maximum number of entries kept in the log. */
const MAX_ENTRIES = 200;

/** Session log slice of the global store. */
export interface SessionLogState {
  /** Recorded events, oldest first. */
  readonly entries: readonly SessionLogEntry[];
  /** Id assigned to the next recorded event. */
  readonly nextId: number;
}

/** Slice state before any event is recorded. */
export const initialSessionLogState: SessionLogState = { entries: [], nextId: 1 };

/** The session log feature: reducer plus generated selectors. */
export const sessionLogFeature = createFeature({
  name: 'sessionLog',
  reducer: createReducer(
    initialSessionLogState,
    on(
      SessionLogActions.recorded,
      (state, { event, at }): SessionLogState => ({
        entries: [...state.entries, { id: state.nextId, at, event }].slice(-MAX_ENTRIES),
        nextId: state.nextId + 1,
      }),
    ),
    on(
      SessionLogActions.cleared,
      (state): SessionLogState => ({ entries: [], nextId: state.nextId }),
    ),
    on(
      SendActions.fileSelected,
      ReceiveActions.codeEntered,
      (state): SessionLogState => ({ entries: [], nextId: state.nextId }),
    ),
  ),
});
