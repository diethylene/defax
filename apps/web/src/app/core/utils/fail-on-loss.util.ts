import type { OperatorFunction } from 'rxjs';
import { Observable } from 'rxjs';
import type { RtcChannel } from '../interfaces/rtc-channel.interface';
import type { TransferEvent } from '../types/transfer-event.type';

/**
 * Fails the stream with peer-lost when the channel is lost before it settles.
 * @param channel Open data channel whose loss ends the transfer.
 * @returns Operator emitting the failure and completing on loss.
 */
export const failOnLoss =
  (channel: RtcChannel): OperatorFunction<TransferEvent, TransferEvent> =>
  (source: Observable<TransferEvent>): Observable<TransferEvent> =>
    new Observable<TransferEvent>((subscriber) => {
      const loss = channel.lost$.subscribe(() => {
        subscriber.next({ type: 'failed', error: 'peer-lost' });
        subscriber.complete();
      });
      const work = source.subscribe(subscriber);
      return () => {
        work.unsubscribe();
        loss.unsubscribe();
      };
    });
