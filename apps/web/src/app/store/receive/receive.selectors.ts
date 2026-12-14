import { createSelector } from '@ngrx/store';
import type { TransferErrorCopy } from '@web/core/interfaces/transfer-error-copy.interface';
import * as Match from 'effect/Match';
import { receiveFeature } from './receive.reducer';
import type { ReceiveErrorTag } from './receive-transitions';

/** Copy for every reason a receive can stop. */
export const receiveErrorCopy = {
  'handshake-failed': {
    message: "Couldn't connect securely",
    detail:
      "The secure link to the sender couldn't be set up. Check the code with the sender, then start over.",
  },
  'transfer-failed': {
    message: 'The transfer was interrupted',
    detail:
      'The connection dropped before the file finished. Keep both devices online, then start over.',
  },
  'verification-failed': {
    message: "The file didn't arrive intact",
    detail:
      "Your copy didn't match the sender's, so it can't be trusted. Ask the sender to start over.",
  },
  'storage-full': {
    message: 'Not enough storage space',
    detail: 'This device ran out of space for the file. Free up some space, then start over.',
  },
  'missing-metadata': {
    message: 'The file details were missing',
    detail:
      "The sender didn't share the file's name, size or checksum, so it couldn't be received safely. Ask the sender to start over.",
  },
  'peer-lost': {
    message: 'The other device disconnected',
    detail:
      'It closed the page or lost its connection before the transfer finished. Start over when both devices are ready.',
  },
  'connection-lost': {
    message: 'This device lost its connection',
    detail: 'The connection to the server dropped. Check your network, then start over.',
  },
  'room-expired': {
    message: 'The session timed out',
    detail:
      "The connection to the other device wasn't set up in time. Start over to get a new code.",
  },
} satisfies Record<ReceiveErrorTag, TransferErrorCopy>;

/** Copy for the current receive failure, or undefined when there is none. */
export const selectReceiveErrorCopy = createSelector(
  receiveFeature.selectStatus,
  (status): TransferErrorCopy | undefined =>
    Match.value(status).pipe(
      Match.when({ _tag: 'Failed' }, (failed) => receiveErrorCopy[failed.error]),
      Match.orElse(() => undefined),
    ),
);
