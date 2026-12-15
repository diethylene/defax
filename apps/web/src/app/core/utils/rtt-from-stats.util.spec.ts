import { describe, expect, it } from 'vitest';
import { rttFromStats } from './rtt-from-stats.util';

/** A candidate of the given kind, referenced by a pair. */
const candidate = (id: string, type: string, candidateType: string) => ({
  id,
  type,
  candidateType,
});

/** Local and remote candidates of the given kinds. */
const candidates = (local: string, remote: string) => [
  candidate('local-1', 'local-candidate', local),
  candidate('remote-1', 'remote-candidate', remote),
];

/** A selected pair stat joining the local and remote candidates. */
const pair = (overrides: Record<string, unknown> = {}) => ({
  id: 'pair-1',
  type: 'candidate-pair',
  localCandidateId: 'local-1',
  remoteCandidateId: 'remote-1',
  selected: true,
  ...overrides,
});

describe('rttFromStats', () => {
  describe('success', () => {
    it('returns the selected pair round-trip time in milliseconds', () => {
      const stats = [pair({ currentRoundTripTime: 0.125 }), ...candidates('host', 'srflx')];

      expect(rttFromStats(stats)).toBe(125);
    });

    it('reads the selected pair over an earlier nominated one', () => {
      const stats = [
        pair({ id: 'pair-0', selected: undefined, nominated: true, currentRoundTripTime: 0.5 }),
        pair({ currentRoundTripTime: 0.125 }),
      ];

      expect(rttFromStats(stats)).toBe(125);
    });
  });

  describe('invariants', () => {
    it('returns undefined when the chosen pair reports no round-trip time', () => {
      expect(rttFromStats([pair()])).toBeUndefined();
    });

    it('returns undefined when no candidate pair exists', () => {
      expect(rttFromStats(candidates('host', 'srflx'))).toBeUndefined();
    });

    it('returns undefined when the snapshot fails to parse', () => {
      expect(rttFromStats([{ id: 1 }])).toBeUndefined();
    });
  });
});
