import type { FileMetadata } from '@contract/signal/file-metadata.model';
import type { Identity } from '@contract/signal/identity.model';
import { createActionGroup, emptyProps, props } from '@ngrx/store';
import type { TransferRoute } from '@web/core/interfaces/transfer.interface';
import type { SignalLoss } from '@web/core/types/signal-loss.type';
import type { ReceiveCode } from '@web/core/utils/passcode.util';
import type { CodeEntry, CodeFieldValidity } from './code-entry.type';
import type { ReceiveErrorTag } from './receive-transitions';

/** Everything that can happen to the receive slice. */
export const ReceiveActions = createActionGroup({
  source: 'Receive',
  events: {
    'Code Entered': props<{ readonly code: ReceiveCode }>(),
    'Code Field Checked': props<{
      readonly field: keyof CodeEntry;
      readonly validity: CodeFieldValidity;
    }>(),
    'Sas Computed': props<{
      readonly sas: string;
      readonly peerIdentity: Identity;
      readonly file: FileMetadata | undefined;
    }>(),
    'Digest Received': props<{ readonly digest: string }>(),
    'Handshake Failed': emptyProps(),
    Accepted: emptyProps(),
    'Transfer Started': props<{ readonly total: number }>(),
    'Transfer Connected': emptyProps(),
    'Transfer Routed': props<{ readonly route: TransferRoute }>(),
    'Transfer Progress': props<{ readonly received: number }>(),
    'Transfer Complete': emptyProps(),
    'Transfer Verified': props<{ readonly elapsed: number }>(),
    'Transfer Failed': props<{ readonly error: ReceiveErrorTag }>(),
    'Connection Lost': props<{ readonly reason: SignalLoss }>(),
    Reset: emptyProps(),
    Disconnect: emptyProps(),
  },
});
