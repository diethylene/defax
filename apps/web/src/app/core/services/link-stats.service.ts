import { Injectable } from '@angular/core';
import {
  catchError,
  EMPTY,
  from,
  fromEvent,
  interval,
  map,
  type Observable,
  Subject,
  switchMap,
  takeUntil,
} from 'rxjs';
import { environment } from '../../../environments/environment';
import type { LinkStats } from '../interfaces/link-stats.interface';
import type { DataChannelSource } from '../types/data-channel-source.type';
import type { PeerConnectionSource } from '../types/peer-connection-source.type';
import { rttFromStats } from '../utils/rtt-from-stats.util';

/** One open channel and the peer that owns it. */
interface LinkSource {
  /** Channel whose buffer is sampled. */
  readonly channel: DataChannelSource;
  /** Peer connection whose stats are sampled. */
  readonly peer: PeerConnectionSource;
}

/** Samples the open data channel's link stats once per interval. */
@Injectable({ providedIn: 'root' })
export class LinkStatsService {
  /** Most recently attached open channel and peer. */
  private readonly links$ = new Subject<LinkSource>();
  /** Sampled link stats, restarting whenever another channel attaches. */
  readonly stats$: Observable<LinkStats> = this.links$.pipe(
    switchMap(({ channel, peer }) =>
      interval(environment.ui.sampleInterval).pipe(
        switchMap(() =>
          from(peer.getStats()).pipe(
            map(
              (report): LinkStats => ({
                rttMs: rttFromStats(Array.from(report.values())),
                bufferedBytes: channel.bufferedAmount,
              }),
            ),
            catchError(() => EMPTY),
          ),
        ),
        takeUntil(fromEvent(channel, 'close')),
      ),
    ),
  );

  /**
   * Starts sampling on the newly opened channel and peer.
   * @param channel Open data channel whose buffer is sampled.
   * @param peer Peer connection whose stats are sampled.
   */
  attach(channel: DataChannelSource, peer: PeerConnectionSource): void {
    this.links$.next({ channel, peer });
  }
}
