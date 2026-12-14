import { lastValueFrom, NEVER, type Observable, of, Subject, toArray } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { RtcChannel } from '../interfaces/rtc-channel.interface';
import type { TransferEvent } from '../types/transfer-event.type';
import { failOnLoss } from './fail-on-loss.util';

/**
 * Builds a channel whose only live input is its loss stream.
 * @param lost Loss stream the fake reports.
 * @returns Channel exposing that loss stream.
 */
const aChannel = (lost: Observable<void>): RtcChannel => ({
  send: () => NEVER,
  messages$: NEVER,
  drain: () => NEVER,
  close: () => undefined,
  route$: NEVER,
  sendControl: () => undefined,
  control$: NEVER,
  heard$: NEVER,
  lost$: lost,
});

describe('failOnLoss', () => {
  describe('success', () => {
    it('passes the source events through while the channel lives', async () => {
      const progress: TransferEvent = { type: 'progress', transferred: 10 };
      const complete: TransferEvent = { type: 'complete' };
      const stream = of(progress, complete).pipe(failOnLoss(aChannel(NEVER)));

      await expect(lastValueFrom(stream.pipe(toArray()))).resolves.toEqual([progress, complete]);
    });
  });

  describe('invariants', () => {
    it('fails with peer-lost and completes when the channel is lost', () => {
      const lost = new Subject<void>();
      const source = new Subject<TransferEvent>();
      const events: TransferEvent[] = [];
      source.pipe(failOnLoss(aChannel(lost))).subscribe((event) => events.push(event));

      source.next({ type: 'progress', transferred: 10 });
      lost.next();
      source.next({ type: 'progress', transferred: 20 });

      expect(events).toEqual([
        { type: 'progress', transferred: 10 },
        { type: 'failed', error: 'peer-lost' },
      ]);
    });

    it('completes when the source settles before any loss', async () => {
      const stream = of<TransferEvent>({ type: 'complete' }).pipe(failOnLoss(aChannel(NEVER)));

      await expect(lastValueFrom(stream)).resolves.toEqual({ type: 'complete' });
    });

    it('unsubscribes the source when the channel is lost', () => {
      const lost = new Subject<void>();
      const source = new Subject<TransferEvent>();
      source.pipe(failOnLoss(aChannel(lost))).subscribe();

      lost.next();

      expect(source.observed).toBe(false);
    });
  });
});
