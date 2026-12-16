import type { ErrorCode } from '@contract/signal/error-code.model';
import { createSelector } from '@ngrx/store';
import type { TransferRoute } from '@web/core/interfaces/transfer.interface';
import type { SignalLoss } from '@web/core/types/signal-loss.type';
import type { LogEntry } from '@web/shared/components/redesign/event-log/log-entry.interface';
import type { StatusTone } from '@web/shared/types/status-tone.type';
import { formatClockTime } from '@web/shared/utils/format-clock-time.util';
import { formatFileSize } from '@web/shared/utils/format-file-size.util';
import type { ReceiveErrorTag } from '@web/store/receive/receive-transitions';
import type { SendErrorTag } from '@web/store/send/send-transitions';
import * as Match from 'effect/Match';
import { sessionLogFeature } from './session-log.reducer';
import type { SessionLogEntry } from './session-log-entry.interface';

/** Text and tone shown for one logged event. */
interface EventCopy {
  /** Short label describing the event. */
  readonly text: string;
  /** Tone colouring the entry's status dot. */
  readonly tone: StatusTone;
}

/** Copy for each relay error code. */
export const relayErrorCopy = {
  'room-full': 'Room Full',
  'room-expired': 'Room Expired',
  'protocol-mismatch': 'Protocol Mismatch',
  'peer-failed': 'Peer Failed',
} satisfies Record<ErrorCode, string>;

/** Copy for each reason a send or receive can fail. */
export const failedCopy = {
  'handshake-failed': 'Handshake Failed',
  'hash-failed': 'Fingerprint Failed (SHA-256)',
  'room-failed': 'Room Failed',
  'transfer-failed': 'Transfer Failed',
  'verification-failed': 'Verification Failed',
  'storage-full': 'Storage Full',
  'missing-metadata': 'Missing Metadata',
  'peer-lost': 'Peer Lost',
  'connection-lost': 'Connection Lost',
  'room-expired': 'Room Expired',
} satisfies Record<SendErrorTag | ReceiveErrorTag, string>;

/** Copy for each reason the signaling connection was lost. */
export const connectionLostCopy = {
  'peer-lost': 'Peer Lost',
  'connection-lost': 'Connection Lost',
  'room-expired': 'Room Expired',
} satisfies Record<SignalLoss, string>;

/** Copy and tone for each transfer route. */
const routeCopy = {
  direct: { text: 'Route: Direct', tone: 'muted' },
  relay: { text: 'Route: Relay', tone: 'warning' },
} satisfies Record<TransferRoute, EventCopy>;

/**
 * Builds an event copy entry.
 * @param text Short label describing the event.
 * @param tone Tone colouring the entry's status dot.
 * @returns Copy entry for the event.
 */
const copy = (text: string, tone: StatusTone): EventCopy => ({ text, tone });

/**
 * Builds the HashComplete text from the entry and its preceding start.
 * @param at Clock reading of the HashComplete entry.
 * @param startedAt Clock reading of the latest earlier HashStarted entry.
 * @returns Text with the elapsed time when a start exists.
 */
const hashCompleteText = (at: number, startedAt: number | undefined): string => {
  if (startedAt === undefined) return 'Fingerprint Made (SHA-256)';
  return `Fingerprint Made (SHA-256) · ${at - startedAt} ms`;
};

/**
 * Finds the latest earlier HashStarted reading before an index.
 * @param entries All entries in the log.
 * @param index Index of the entry being formatted.
 * @returns Clock reading of the latest earlier HashStarted entry.
 */
const lastHashStartedAt = (
  entries: readonly SessionLogEntry[],
  index: number,
): number | undefined =>
  entries
    .slice(0, index)
    .filter((entry) => entry.event._tag === 'HashStarted')
    .at(-1)?.at;

/**
 * Builds the text and tone for one entry.
 * @param entry Entry being formatted.
 * @param startedAt Clock reading of the latest earlier HashStarted entry.
 * @returns Copy describing the entry.
 */
const copyOf = (entry: SessionLogEntry, startedAt: number | undefined): EventCopy =>
  Match.valueTags(entry.event, {
    FileRead: ({ size }) => copy(`File Read · ${formatFileSize(size)}`, 'success'),
    HashStarted: () => copy('Making Fingerprint (SHA-256)', 'warning'),
    HashComplete: () => copy(hashCompleteText(entry.at, startedAt), 'success'),
    RoomCreated: () => copy('Room Created', 'success'),
    CodeIssued: () => copy('Code Issued', 'muted'),
    WaitingForPeer: () => copy('Waiting for Peer', 'warning'),
    CodeEntered: () => copy('Code Entered', 'muted'),
    RoomJoined: () => copy('Room Joined', 'success'),
    PeerJoined: () => copy('Peer Joined', 'success'),
    PeerKeyReceived: () => copy('CPace Key Received', 'muted'),
    KeysDerived: () => copy('Keys Derived', 'success'),
    PeerDetailsReceived: () => copy('Peer Details Received', 'muted'),
    MetadataReceived: () => copy('Metadata Received', 'muted'),
    HashReceived: () => copy('Fingerprint Received (SHA-256)', 'muted'),
    HandshakeComplete: () => copy('Handshake Complete', 'success'),
    AwaitingReceiver: () => copy('Waiting for Receiver', 'warning'),
    AwaitingYou: () => copy('Awaiting Confirmation', 'warning'),
    ReceiverAccepted: () => copy('Receiver Accepted', 'success'),
    Accepted: () => copy('Accepted', 'success'),
    OfferReceived: () => copy('Offer Received', 'muted'),
    AnswerReceived: () => copy('Answer Received', 'muted'),
    TransferStarted: () => copy('Transfer Started', 'success'),
    DataChannelOpen: () => copy('Data Channel Open', 'success'),
    Route: ({ route }) => routeCopy[route],
    AllBytesSent: () => copy('All Bytes Sent', 'success'),
    AllBytesReceived: () => copy('All Bytes Received', 'success'),
    PeerVerified: () => copy('Receiver Matched the Fingerprint (SHA-256)', 'success'),
    Verified: () => copy('Fingerprint Matched (SHA-256)', 'success'),
    SessionClosed: () => copy('Session Closed', 'muted'),
    KeysDiscarded: () => copy('Keys Discarded', 'muted'),
    Canceled: () => copy('Canceled', 'muted'),
    PeerLeft: () => copy('Peer Left', 'destructive'),
    RelayError: ({ code }) => copy(relayErrorCopy[code], 'destructive'),
    Failed: ({ error }) => copy(failedCopy[error], 'destructive'),
    ConnectionLost: ({ reason }) => copy(connectionLostCopy[reason], 'destructive'),
  });

/**
 * Converts one stored entry into a display row.
 * @param entry Stored entry to render.
 * @param entries All entries in the log.
 * @param index Index of the entry being rendered.
 * @returns Log row for the event log component.
 */
const toLogEntry = (
  entry: SessionLogEntry,
  entries: readonly SessionLogEntry[],
  index: number,
): LogEntry => ({
  id: String(entry.id),
  time: formatClockTime(entry.at),
  ...copyOf(entry, lastHashStartedAt(entries, index)),
});

/** Rows the event log shows for the stored session events. */
export const selectSessionLog = createSelector(
  sessionLogFeature.selectEntries,
  (entries): readonly LogEntry[] =>
    entries.map((entry, index) => toLogEntry(entry, entries, index)),
);
