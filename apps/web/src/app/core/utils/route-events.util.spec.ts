import { NEVER, type Observable, Subject } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { RtcChannel } from '../interfaces/rtc-channel.interface';
import type { TransferRoute } from '../interfaces/transfer.interface';
import type { TransferEvent } from '../types/transfer-event.type';
import { routeEventsOf } from './route-events.util';

/**
 * Builds a channel whose only live input is its route stream.
 * @param route Route stream the fake reports.
 * @returns Channel exposing that route stream.
 */
const aChannel = (route: Observable<TransferRoute>): RtcChannel => ({
  send: () => NEVER,
  messages$: NEVER,
  drain: () => NEVER,
  close: () => undefined,
  route$: route,
  sendControl: () => undefined,
  control$: NEVER,
  heard$: NEVER,
  lost$: NEVER,
});

describe('routeEventsOf', () => {
  describe('success', () => {
    it('reports the current route as a transfer event', () => {
      const route = new Subject<TransferRoute>();
      const events: TransferEvent[] = [];
      routeEventsOf(aChannel(route), new Subject<TransferEvent>()).subscribe((event) =>
        events.push(event),
      );

      route.next('relay');

      expect(events).toEqual([{ type: 'route', route: 'relay' }]);
    });
  });

  describe('invariants', () => {
    it('reports only the routes that differ from the last one', () => {
      const route = new Subject<TransferRoute>();
      const events: TransferEvent[] = [];
      routeEventsOf(aChannel(route), new Subject<TransferEvent>()).subscribe((event) =>
        events.push(event),
      );

      route.next('relay');
      route.next('relay');
      route.next('direct');

      expect(events).toEqual([
        { type: 'route', route: 'relay' },
        { type: 'route', route: 'direct' },
      ]);
    });

    it('stops reporting once the transfer completes', () => {
      const route = new Subject<TransferRoute>();
      const transfer = new Subject<TransferEvent>();
      const events: TransferEvent[] = [];
      routeEventsOf(aChannel(route), transfer).subscribe((event) => events.push(event));

      transfer.next({ type: 'complete' });
      route.next('relay');

      expect(events).toEqual([]);
    });

    it('stops reporting once the transfer fails', () => {
      const route = new Subject<TransferRoute>();
      const transfer = new Subject<TransferEvent>();
      const events: TransferEvent[] = [];
      routeEventsOf(aChannel(route), transfer).subscribe((event) => events.push(event));

      transfer.next({ type: 'failed', error: 'peer-lost' });
      route.next('relay');

      expect(events).toEqual([]);
    });
  });
});
