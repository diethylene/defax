import { inject } from '@angular/core';
import type { SealedKind } from '@contract/signal/sealed-kind.model';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { HandshakeEventsService } from '@web/core/services/handshake-events.service';
import { SignalTransport } from '@web/core/services/signal-transport.service';
import type { Flow } from '@web/core/types/flow.type';
import type { SessionEvent } from '@web/core/types/session-event.type';
import { flowFromUrl } from '@web/core/utils/flow-from-url.util';
import type { SignalMessage } from '@web/core/utils/signal-message.util';
import { selectUrl } from '@web/store/router/router.selectors';
import * as Match from 'effect/Match';
import { concatMap, distinctUntilChanged, filter, map, skip, timestamp } from 'rxjs';
import { ReceiveActions } from '../receive/receive.actions';
import { SendActions } from '../send/send.actions';
import { SessionLogActions } from './session-log.actions';

/** Send actions whose events are recorded in the session log. */
const LOGGED_SEND_ACTIONS = [
  SendActions.fileSelected,
  SendActions.hashStarted,
  SendActions.hashComplete,
  SendActions.roomCreated,
  SendActions.passwordGenerated,
  SendActions.sasComputed,
  SendActions.handshakeFailed,
  SendActions.roomFailed,
  SendActions.hashFailed,
  SendActions.transferFailed,
  SendActions.connectionLost,
  SendActions.transferStarted,
  SendActions.transferConnected,
  SendActions.transferRouted,
  SendActions.transferComplete,
  SendActions.transferVerified,
  SendActions.disconnect,
] as const;

/** Send action type handled by the session log. */
type LoggedSendAction = ReturnType<(typeof LOGGED_SEND_ACTIONS)[number]>;

/** Receive actions whose events are recorded in the session log. */
const LOGGED_RECEIVE_ACTIONS = [
  ReceiveActions.codeEntered,
  ReceiveActions.sasComputed,
  ReceiveActions.handshakeFailed,
  ReceiveActions.accepted,
  ReceiveActions.transferStarted,
  ReceiveActions.transferConnected,
  ReceiveActions.transferRouted,
  ReceiveActions.transferComplete,
  ReceiveActions.transferFailed,
  ReceiveActions.transferVerified,
  ReceiveActions.connectionLost,
  ReceiveActions.disconnect,
] as const;

/** Receive action type handled by the session log. */
type LoggedReceiveAction = ReturnType<(typeof LOGGED_RECEIVE_ACTIONS)[number]>;

/**
 * Groups session event literals with the union type.
 * @param items Events to group.
 * @returns The events in order.
 */
const events = (...items: readonly SessionEvent[]): readonly SessionEvent[] => items;

/** Events each sealed payload kind records. */
const sealedKindEvents = {
  'peer-info': events({ _tag: 'PeerDetailsReceived' }),
  file: events({ _tag: 'MetadataReceived' }),
  'file-hash': events({ _tag: 'HashReceived' }),
  accept: events({ _tag: 'ReceiverAccepted' }),
  'rtc-offer': events({ _tag: 'OfferReceived' }),
  'rtc-answer': events({ _tag: 'AnswerReceived' }),
  disconnect: events({ _tag: 'PeerLeft' }),
  'rtc-ice': events(),
} satisfies Record<SealedKind, readonly SessionEvent[]>;

/**
 * Lists the events a send action records.
 * @param action Logged send action.
 * @returns Events in display order.
 */
const sendEventsFor = (action: LoggedSendAction): readonly SessionEvent[] =>
  Match.value(action).pipe(
    Match.when({ type: SendActions.fileSelected.type }, ({ file }) =>
      events({ _tag: 'FileRead', size: file.size }),
    ),
    Match.when({ type: SendActions.hashStarted.type }, () => events({ _tag: 'HashStarted' })),
    Match.when({ type: SendActions.hashComplete.type }, () => events({ _tag: 'HashComplete' })),
    Match.when({ type: SendActions.roomCreated.type }, () => events({ _tag: 'RoomCreated' })),
    Match.when({ type: SendActions.passwordGenerated.type }, () =>
      events({ _tag: 'CodeIssued' }, { _tag: 'WaitingForPeer' }),
    ),
    Match.when({ type: SendActions.sasComputed.type }, () =>
      events({ _tag: 'HandshakeComplete' }, { _tag: 'AwaitingReceiver' }),
    ),
    Match.when({ type: SendActions.handshakeFailed.type }, () =>
      events({ _tag: 'Failed', error: 'handshake-failed' }),
    ),
    Match.when({ type: SendActions.roomFailed.type }, () =>
      events({ _tag: 'Failed', error: 'room-failed' }),
    ),
    Match.when({ type: SendActions.hashFailed.type }, () =>
      events({ _tag: 'Failed', error: 'hash-failed' }),
    ),
    Match.when({ type: SendActions.transferFailed.type }, ({ error }) =>
      events({ _tag: 'Failed', error }),
    ),
    Match.when({ type: SendActions.connectionLost.type }, ({ reason }) =>
      events({ _tag: 'ConnectionLost', reason }),
    ),
    Match.when({ type: SendActions.transferStarted.type }, () =>
      events({ _tag: 'TransferStarted' }),
    ),
    Match.when({ type: SendActions.transferConnected.type }, () =>
      events({ _tag: 'DataChannelOpen' }),
    ),
    Match.when({ type: SendActions.transferRouted.type }, ({ route }) =>
      events({ _tag: 'Route', route }),
    ),
    Match.when({ type: SendActions.transferComplete.type }, () => events({ _tag: 'AllBytesSent' })),
    Match.when({ type: SendActions.transferVerified.type }, () =>
      events({ _tag: 'PeerVerified' }, { _tag: 'SessionClosed' }, { _tag: 'KeysDiscarded' }),
    ),
    Match.when({ type: SendActions.disconnect.type }, () => events({ _tag: 'Canceled' })),
    Match.exhaustive,
  );

/**
 * Lists the events a receive action records.
 * @param action Logged receive action.
 * @returns Events in display order.
 */
const receiveEventsFor = (action: LoggedReceiveAction): readonly SessionEvent[] =>
  Match.value(action).pipe(
    Match.when({ type: ReceiveActions.codeEntered.type }, () => events({ _tag: 'CodeEntered' })),
    Match.when({ type: ReceiveActions.sasComputed.type }, () =>
      events({ _tag: 'HandshakeComplete' }, { _tag: 'AwaitingYou' }),
    ),
    Match.when({ type: ReceiveActions.handshakeFailed.type }, () =>
      events({ _tag: 'Failed', error: 'handshake-failed' }),
    ),
    Match.when({ type: ReceiveActions.accepted.type }, () => events({ _tag: 'Accepted' })),
    Match.when({ type: ReceiveActions.transferStarted.type }, () =>
      events({ _tag: 'TransferStarted' }),
    ),
    Match.when({ type: ReceiveActions.transferConnected.type }, () =>
      events({ _tag: 'DataChannelOpen' }),
    ),
    Match.when({ type: ReceiveActions.transferRouted.type }, ({ route }) =>
      events({ _tag: 'Route', route }),
    ),
    Match.when({ type: ReceiveActions.transferComplete.type }, () =>
      events({ _tag: 'AllBytesReceived' }),
    ),
    Match.when({ type: ReceiveActions.transferFailed.type }, ({ error }) =>
      events({ _tag: 'Failed', error }),
    ),
    Match.when({ type: ReceiveActions.transferVerified.type }, () =>
      events({ _tag: 'Verified' }, { _tag: 'SessionClosed' }, { _tag: 'KeysDiscarded' }),
    ),
    Match.when({ type: ReceiveActions.connectionLost.type }, ({ reason }) =>
      events({ _tag: 'ConnectionLost', reason }),
    ),
    Match.when({ type: ReceiveActions.disconnect.type }, () => events({ _tag: 'Canceled' })),
    Match.exhaustive,
  );

/**
 * Lists the events an inbound signaling message records.
 * @param message Inbound signaling message.
 * @returns Events in display order, or none when the message is ignored.
 */
const signalEventsFor = (message: SignalMessage): readonly SessionEvent[] =>
  Match.value(message).pipe(
    Match.when({ type: 'join' }, () => events()),
    Match.when({ type: 'joined' }, () => events({ _tag: 'RoomJoined' })),
    Match.when({ type: 'peer-joined' }, () => events({ _tag: 'PeerJoined' })),
    Match.when({ type: 'pake' }, () => events({ _tag: 'PeerKeyReceived' })),
    Match.when({ type: 'error' }, ({ code }) => events({ _tag: 'RelayError', code })),
    Match.when({ type: 'sealed' }, ({ kind }) => sealedKindEvents[kind]),
    Match.exhaustive,
  );

/** Records session events for send actions. */
export const logSendActions$ = createEffect(
  (actions$ = inject(Actions)) =>
    actions$.pipe(
      ofType(...LOGGED_SEND_ACTIONS),
      timestamp(),
      concatMap(({ value: action, timestamp: at }) =>
        sendEventsFor(action).map((event) => SessionLogActions.recorded({ event, at })),
      ),
    ),
  { functional: true },
);

/** Records session events for receive actions. */
export const logReceiveActions$ = createEffect(
  (actions$ = inject(Actions)) =>
    actions$.pipe(
      ofType(...LOGGED_RECEIVE_ACTIONS),
      timestamp(),
      concatMap(({ value: action, timestamp: at }) =>
        receiveEventsFor(action).map((event) => SessionLogActions.recorded({ event, at })),
      ),
    ),
  { functional: true },
);

/** Records session events for inbound signaling messages. */
export const logSignalMessages$ = createEffect(
  (transport = inject(SignalTransport)) =>
    transport.messages$.pipe(
      timestamp(),
      concatMap(({ value: message, timestamp: at }) =>
        signalEventsFor(message).map((event) => SessionLogActions.recorded({ event, at })),
      ),
    ),
  { functional: true },
);

/** Records the event reported when the handshake derives its keys. */
export const logKeysDerived$ = createEffect(
  (events = inject(HandshakeEventsService)) =>
    events.keysDerived$.pipe(
      timestamp(),
      map(({ timestamp: at }) =>
        SessionLogActions.recorded({ event: { _tag: 'KeysDerived' }, at }),
      ),
    ),
  { functional: true },
);

/**
 * Tells whether a URL names a send or receive flow.
 * @param flow Flow read from the URL, or undefined outside send and receive.
 * @returns Whether the URL names a flow.
 */
const isFlow = (flow: Flow | undefined): flow is Flow => flow !== undefined;

/** Clears the session log whenever the flow switches between send and receive. */
export const clearLogOnFlowSwitch$ = createEffect(
  (store = inject(Store)) =>
    store.select(selectUrl).pipe(
      map((url) => flowFromUrl(url)),
      filter(isFlow),
      distinctUntilChanged(),
      skip(1),
      map(() => SessionLogActions.cleared()),
    ),
  { functional: true },
);
