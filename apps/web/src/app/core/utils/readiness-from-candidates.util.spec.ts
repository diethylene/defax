import type { GatheredCandidate } from '@web/core/interfaces/gathered-candidate.interface';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { readinessFromCandidates } from './readiness-from-candidates.util';

/** A candidate of the given kind with no mapped endpoint. */
const candidateOf = (candidateType: string): GatheredCandidate => ({ candidateType });

/** A server-reflexive candidate mapped to the given endpoint. */
const srflx = (address: string, port: number): GatheredCandidate => ({
  candidateType: 'srflx',
  address,
  port,
});

/** Candidate kinds that never decide readiness on their own. */
const passiveKinds = ['host', 'prflx', ''] as const;

describe('readinessFromCandidates', () => {
  describe('success', () => {
    it('reports DirectPossible when a single srflx endpoint is gathered', () => {
      expect(readinessFromCandidates([candidateOf('host'), srflx('203.0.113.7', 54321)])).toEqual({
        _tag: 'DirectPossible',
      });
    });

    it('reports RelayRequired when a relay candidate exists without srflx', () => {
      expect(readinessFromCandidates([candidateOf('host'), candidateOf('relay')])).toEqual({
        _tag: 'RelayRequired',
      });
    });

    it('reports Offline when only host candidates are gathered', () => {
      expect(readinessFromCandidates([candidateOf('host')])).toEqual({ _tag: 'Offline' });
    });

    it('reports Offline when no candidates were gathered', () => {
      expect(readinessFromCandidates([])).toEqual({ _tag: 'Offline' });
    });
  });

  describe('invariants', () => {
    it('never mutates the candidates it was given', () => {
      fc.assert(
        fc.property(fc.array(fc.constantFrom(...passiveKinds)), (kinds) => {
          const candidates = [
            ...kinds.map(candidateOf),
            srflx('203.0.113.7', 1000),
            srflx('203.0.113.7', 2000),
          ];
          const before = candidates.map((candidate) => ({ ...candidate }));

          readinessFromCandidates(candidates);

          expect(candidates).toEqual(before);
        }),
      );
    });

    it('reports Offline for every set without srflx or relay', () => {
      fc.assert(
        fc.property(fc.array(fc.constantFrom(...passiveKinds)), (kinds) => {
          expect(readinessFromCandidates(kinds.map(candidateOf))).toEqual({ _tag: 'Offline' });
        }),
      );
    });

    it('reports RelayRequired for every relay set without srflx', () => {
      fc.assert(
        fc.property(fc.array(fc.constantFrom(...passiveKinds)), (kinds) => {
          expect(
            readinessFromCandidates([...kinds.map(candidateOf), candidateOf('relay')]),
          ).toEqual({ _tag: 'RelayRequired' });
        }),
      );
    });

    it('reports DirectPossible when every srflx candidate shares one endpoint', () => {
      fc.assert(
        fc.property(
          fc.array(fc.constantFrom(...passiveKinds)),
          fc.integer({ min: 1, max: 65_535 }),
          (kinds, port) => {
            expect(
              readinessFromCandidates([
                ...kinds.map(candidateOf),
                srflx('203.0.113.7', port),
                srflx('203.0.113.7', port),
              ]),
            ).toEqual({ _tag: 'DirectPossible' });
          },
        ),
      );
    });

    it('reports RelayRequired whenever two srflx endpoints differ', () => {
      fc.assert(
        fc.property(
          fc
            .tuple(fc.integer({ min: 1, max: 65_535 }), fc.integer({ min: 1, max: 65_535 }))
            .filter(([first, second]) => first !== second),
          ([first, second]) => {
            expect(
              readinessFromCandidates([srflx('203.0.113.7', first), srflx('203.0.113.7', second)]),
            ).toEqual({ _tag: 'RelayRequired' });
          },
        ),
      );
    });
  });

  describe('regressions', () => {
    it('reports RelayRequired when two srflx candidates differ only by mapped port', () => {
      expect(
        readinessFromCandidates([
          srflx('203.0.113.7', 1000),
          srflx('203.0.113.7', 2000),
          candidateOf('host'),
        ]),
      ).toEqual({ _tag: 'RelayRequired' });
    });

    it('reports RelayRequired when two srflx candidates differ only by mapped address', () => {
      expect(
        readinessFromCandidates([
          srflx('203.0.113.7', 1000),
          srflx('198.51.100.9', 1000),
          candidateOf('host'),
        ]),
      ).toEqual({ _tag: 'RelayRequired' });
    });
  });
});
