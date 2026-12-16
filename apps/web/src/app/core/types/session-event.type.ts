import type { ErrorCode } from '@contract/signal/error-code.model';
import type { ReceiveErrorTag } from '@web/store/receive/receive-transitions';
import type { SendErrorTag } from '@web/store/send/send-transitions';
import type { TransferRoute } from '../interfaces/transfer.interface';
import type { SignalLoss } from './signal-loss.type';

/** One protocol event recorded in the session log. */
export type SessionEvent =
  | { readonly _tag: 'FileRead'; readonly size: number }
  | { readonly _tag: 'HashStarted' }
  | { readonly _tag: 'HashComplete' }
  | { readonly _tag: 'RoomCreated' }
  | { readonly _tag: 'CodeIssued' }
  | { readonly _tag: 'WaitingForPeer' }
  | { readonly _tag: 'CodeEntered' }
  | { readonly _tag: 'RoomJoined' }
  | { readonly _tag: 'PeerJoined' }
  | { readonly _tag: 'PeerKeyReceived' }
  | { readonly _tag: 'KeysDerived' }
  | { readonly _tag: 'PeerDetailsReceived' }
  | { readonly _tag: 'MetadataReceived' }
  | { readonly _tag: 'HashReceived' }
  | { readonly _tag: 'HandshakeComplete' }
  | { readonly _tag: 'AwaitingReceiver' }
  | { readonly _tag: 'AwaitingYou' }
  | { readonly _tag: 'ReceiverAccepted' }
  | { readonly _tag: 'Accepted' }
  | { readonly _tag: 'OfferReceived' }
  | { readonly _tag: 'AnswerReceived' }
  | { readonly _tag: 'TransferStarted' }
  | { readonly _tag: 'DataChannelOpen' }
  | { readonly _tag: 'Route'; readonly route: TransferRoute }
  | { readonly _tag: 'AllBytesSent' }
  | { readonly _tag: 'AllBytesReceived' }
  | { readonly _tag: 'PeerVerified' }
  | { readonly _tag: 'Verified' }
  | { readonly _tag: 'SessionClosed' }
  | { readonly _tag: 'KeysDiscarded' }
  | { readonly _tag: 'Canceled' }
  | { readonly _tag: 'PeerLeft' }
  | { readonly _tag: 'RelayError'; readonly code: ErrorCode }
  | { readonly _tag: 'Failed'; readonly error: SendErrorTag | ReceiveErrorTag }
  | { readonly _tag: 'ConnectionLost'; readonly reason: SignalLoss };
