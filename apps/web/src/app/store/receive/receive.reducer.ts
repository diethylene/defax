import { createFeature, createReducer, on } from '@ngrx/store';
import type { CodeEntry } from './code-entry.type';
import { ReceiveActions } from './receive.actions';
import {
  accepted,
  channelOpened,
  completed,
  failed,
  progressed,
  type ReceiveStatus,
  routed,
  started,
  verified,
  withDigest,
  withFailure,
  withSignalLoss,
} from './receive-transitions';

/** Receive slice of the global store. */
export interface ReceiveState {
  /** The current status. */
  readonly status: ReceiveStatus;
  /** Per-field validity of the code being entered. */
  readonly codeEntry: CodeEntry;
}

/** Validity of each code field before any field is checked or submitted. */
const EMPTY_CODE_ENTRY: CodeEntry = { pin: 'empty', word1: 'empty', word2: 'empty' };

/** Validity of each code field once the full code is submitted. */
const VALID_CODE_ENTRY: CodeEntry = { pin: 'valid', word1: 'valid', word2: 'valid' };

/** Slice state before a code is entered. */
export const initialReceiveState: ReceiveState = {
  status: { _tag: 'Idle' },
  codeEntry: EMPTY_CODE_ENTRY,
};

/** The receive feature: reducer plus generated selectors. */
export const receiveFeature = createFeature({
  name: 'receive',
  reducer: createReducer(
    initialReceiveState,
    on(
      ReceiveActions.codeEntered,
      (_, { code }): ReceiveState => ({
        status: { _tag: 'Connecting', code },
        codeEntry: VALID_CODE_ENTRY,
      }),
    ),
    on(
      ReceiveActions.codeFieldChecked,
      (state, { field, validity }): ReceiveState => ({
        ...state,
        codeEntry: { ...state.codeEntry, [field]: validity },
      }),
    ),
    on(
      ReceiveActions.sasComputed,
      (state, { sas, peerIdentity, file }): ReceiveState => ({
        ...state,
        status: { _tag: 'Confirming', sas, peerIdentity, file, digest: undefined },
      }),
    ),
    on(
      ReceiveActions.digestReceived,
      (state, { digest }): ReceiveState => ({
        ...state,
        status: withDigest(state.status, digest),
      }),
    ),
    on(
      ReceiveActions.handshakeFailed,
      (state): ReceiveState => ({
        ...state,
        status: failed('handshake-failed'),
      }),
    ),
    on(
      ReceiveActions.accepted,
      (state): ReceiveState => ({
        ...state,
        status: accepted(state.status),
      }),
    ),
    on(
      ReceiveActions.transferStarted,
      (state, { total }): ReceiveState => ({
        ...state,
        status: started(state.status, total),
      }),
    ),
    on(
      ReceiveActions.transferConnected,
      (state): ReceiveState => ({
        ...state,
        status: channelOpened(state.status),
      }),
    ),
    on(
      ReceiveActions.transferRouted,
      (state, { route }): ReceiveState => ({
        ...state,
        status: routed(state.status, route),
      }),
    ),
    on(
      ReceiveActions.transferProgress,
      (state, { received }): ReceiveState => ({
        ...state,
        status: progressed(state.status, received),
      }),
    ),
    on(
      ReceiveActions.transferComplete,
      (state): ReceiveState => ({
        ...state,
        status: completed(state.status),
      }),
    ),
    on(
      ReceiveActions.transferVerified,
      (state, { elapsed }): ReceiveState => ({
        ...state,
        status: verified(state.status, elapsed),
      }),
    ),
    on(
      ReceiveActions.transferFailed,
      (state, { error }): ReceiveState => ({
        ...state,
        status: withFailure(state.status, error),
      }),
    ),
    on(
      ReceiveActions.connectionLost,
      (state, { reason }): ReceiveState => ({
        ...state,
        status: withSignalLoss(state.status, reason),
      }),
    ),
    on(ReceiveActions.reset, ReceiveActions.disconnect, () => initialReceiveState),
  ),
});
