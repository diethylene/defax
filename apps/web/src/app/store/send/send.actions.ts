import type { FileMetadata } from '@contract/signal/file-metadata.model';
import type { Identity } from '@contract/signal/identity.model';
import type { RoomId } from '@contract/signal/room-id.model';
import { createActionGroup, emptyProps, props } from '@ngrx/store';
import type { TransferRoute } from '@web/core/interfaces/transfer.interface';
import type { SignalLoss } from '@web/core/types/signal-loss.type';
import type { SendErrorTag } from './send-transitions';

/** Everything that can happen to the send slice. */
export const SendActions = createActionGroup({
  source: 'Send',
  events: {
    'File Selected': props<{
      readonly file: File;
      readonly metadata: FileMetadata;
    }>(),
    'Room Created': props<{ readonly roomId: RoomId }>(),
    'Password Generated': props<{ readonly password: string }>(),
    'Sas Computed': props<{
      readonly sas: string;
      readonly peerIdentity: Identity;
    }>(),
    'Handshake Failed': emptyProps(),
    'Room Failed': emptyProps(),
    'Hash Started': emptyProps(),
    'Hash Progress': props<{ readonly processed: number }>(),
    'Hash Complete': props<{ readonly digest: string }>(),
    'Hash Failed': emptyProps(),
    'Transfer Started': props<{ readonly total: number }>(),
    'Transfer Connected': emptyProps(),
    'Transfer Routed': props<{ readonly route: TransferRoute }>(),
    'Transfer Progress': props<{ readonly sent: number }>(),
    'Transfer Complete': emptyProps(),
    'Transfer Verified': props<{ readonly elapsed: number }>(),
    'Transfer Failed': props<{ readonly error: SendErrorTag }>(),
    'Connection Lost': props<{ readonly reason: SignalLoss }>(),
    Reset: emptyProps(),
    Disconnect: emptyProps(),
  },
});
