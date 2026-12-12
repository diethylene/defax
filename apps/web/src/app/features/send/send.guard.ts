import type { CanActivateFn, CanDeactivateFn } from '@angular/router';
import { createPhaseRouteGuard } from '@web/core/guards/transfer-phase.guard';
import { SendActions } from '@web/store/send/send.actions';
import { phaseForStatus, selectSendStatus } from '@web/store/send/send.selectors';
import type { SendPhase } from '@web/store/send/send-phase.type';
import { routeForPhase } from '@web/store/send/send-phase.util';
import type { SendStatus } from '@web/store/send/send-transitions';
import * as Match from 'effect/Match';

/**
 * Tells whether leaving a status loses nothing.
 * @param status Current send status.
 * @returns True when nothing is in flight.
 */
const isSafeToLeave = (status: SendStatus): boolean =>
  Match.value(status).pipe(
    Match.tag('Idle', 'Done', 'Failed', () => true),
    Match.orElse(() => false),
  );

/** Guards the send routes by the status the send slice holds. */
const sendGuards = createPhaseRouteGuard<SendStatus, SendPhase>({
  selectStatus: selectSendStatus,
  phaseForStatus: (status) => phaseForStatus[status._tag],
  routeForPhase,
  idleRoute: routeForPhase('idle'),
  disconnect: SendActions.disconnect,
  reset: SendActions.reset,
  isSafeToLeave,
});

/** Keeps a send route on the page its status owns. */
export const sendCanActivate: CanActivateFn = sendGuards.canActivate;

/** Confirms before leaving a send that is still running. */
export const sendCanDeactivate: CanDeactivateFn<unknown> = sendGuards.canDeactivate;
