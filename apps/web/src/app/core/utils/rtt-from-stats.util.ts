import { pipe } from 'effect/Function';
import * as Option from 'effect/Option';
import * as Result from 'effect/Result';
import * as Schema from 'effect/Schema';
import { IceStats } from '../models/ice-stats.model';
import { chosenPair } from './chosen-pair.util';

/**
 * Reads the chosen pair's round-trip time from a WebRTC stats snapshot.
 * @param stats Raw stat entries from `RTCPeerConnection.getStats`.
 * @returns Round-trip time in milliseconds, or undefined when unavailable or unparseable.
 */
export const rttFromStats = (stats: readonly unknown[]): number | undefined =>
  pipe(
    Schema.decodeUnknownResult(IceStats)(stats),
    Result.match({
      onSuccess: (entries) =>
        pipe(
          Option.fromUndefinedOr(chosenPair(entries)?.currentRoundTripTime),
          Option.map((seconds) => seconds * 1000),
          Option.getOrUndefined,
        ),
      onFailure: () => undefined,
    }),
  );
