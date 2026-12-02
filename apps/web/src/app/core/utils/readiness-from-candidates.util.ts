import type { GatheredCandidate } from '@web/core/interfaces/gathered-candidate.interface';
import type { Readiness } from '@web/store/connectivity/connectivity-status.type';
import * as EffectArray from 'effect/Array';
import { pipe } from 'effect/Function';
import * as Match from 'effect/Match';
import * as Option from 'effect/Option';

/** Readiness when the device can be reached directly. */
const directPossible: Readiness = { _tag: 'DirectPossible' };
/** Readiness when the connection needs a relay. */
const relayRequired: Readiness = { _tag: 'RelayRequired' };
/** Readiness when the probe gathered nothing usable. */
const offline: Readiness = { _tag: 'Offline' };

/**
 * Reads the mapped endpoint of a candidate as `address:port`.
 * @param candidate Gathered candidate.
 * @returns The endpoint, or none when the address or port is absent.
 */
const endpointOf = (candidate: GatheredCandidate): Option.Option<string> =>
  pipe(
    Option.all([Option.fromUndefinedOr(candidate.address), Option.fromUndefinedOr(candidate.port)]),
    Option.map(([address, port]) => `${address}:${port}`),
  );

/**
 * Collects the distinct mapped endpoints of the server-reflexive candidates.
 * @param candidates Gathered candidates.
 * @returns One string per distinct srflx endpoint.
 */
const srflxEndpoints = (candidates: readonly GatheredCandidate[]): readonly string[] =>
  pipe(
    candidates,
    EffectArray.filter((candidate) => candidate.candidateType === 'srflx'),
    EffectArray.map(endpointOf),
    EffectArray.getSomes,
    EffectArray.dedupe,
  );

/**
 * Tests whether any relay candidate was gathered.
 * @param candidates Gathered candidates.
 * @returns True when at least one candidate is a relay.
 */
const hasRelay = (candidates: readonly GatheredCandidate[]): boolean =>
  pipe(
    candidates,
    EffectArray.some((candidate) => candidate.candidateType === 'relay'),
  );

/**
 * Classifies the candidates gathered by the self-check probe.
 * @param candidates ICE candidates with their mapped endpoints.
 * @returns `RelayRequired` for a symmetric NAT or relay-only set, `DirectPossible` for a consistent srflx endpoint, else `Offline`.
 */
export const readinessFromCandidates = (candidates: readonly GatheredCandidate[]): Readiness =>
  pipe(
    {
      /** Number of distinct mapped endpoints among the srflx candidates. */
      endpointCount: pipe(srflxEndpoints(candidates), EffectArray.length),
      /** Whether a relay candidate was gathered. */
      hasRelay: hasRelay(candidates),
    },
    (observed) =>
      Match.value(observed).pipe(
        Match.when(
          (value) => value.endpointCount > 1,
          () => relayRequired,
        ),
        Match.when(
          (value) => value.endpointCount === 1,
          () => directPossible,
        ),
        Match.when(
          (value) => value.hasRelay,
          () => relayRequired,
        ),
        Match.orElse(() => offline),
      ),
  );
