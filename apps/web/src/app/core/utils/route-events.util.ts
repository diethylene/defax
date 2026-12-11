import { distinctUntilChanged, filter, map, type Observable, take, takeUntil } from 'rxjs';
import type { RtcChannel } from '../interfaces/rtc-channel.interface';
import type { TransferEvent } from '../types/transfer-event.type';

/**
 * Emits the channel's live route as transfer events until the transfer ends.
 * @param channel Open data channel carrying the route.
 * @param transfer$ Transfer events whose end stops the route feed.
 * @returns Observable of distinct route events.
 */
export const routeEventsOf = (
  channel: RtcChannel,
  transfer$: Observable<TransferEvent>,
): Observable<TransferEvent> =>
  channel.route$.pipe(
    distinctUntilChanged(),
    takeUntil(
      transfer$.pipe(
        filter((event) => event.type === 'complete' || event.type === 'failed'),
        take(1),
      ),
    ),
    map((route): TransferEvent => ({ type: 'route', route })),
  );
