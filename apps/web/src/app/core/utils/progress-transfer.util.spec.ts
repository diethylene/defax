import type { TransferMetricsState } from '@web/store/transfer-metrics/transfer-metrics.reducer';
import { describe, expect, it } from 'vitest';
import type { LiveTransfer } from '../interfaces/live-transfer.interface';
import { toProgressTransfer } from './progress-transfer.util';

/** Metrics read before a transfer reports its first byte. */
const IDLE: TransferMetricsState['sample'] = { _tag: 'Idle' };

/**
 * Builds the live transfer a running send or receive reports.
 * @param overrides Live values the test cares about.
 * @returns A live transfer with every other value at its default.
 */
const aLiveTransfer = (overrides: Partial<LiveTransfer> = {}): LiveTransfer => ({
  transferred: 0,
  total: 100,
  route: undefined,
  verified: false,
  verifying: false,
  fileName: 'notes.txt',
  peerBrowser: 'Firefox',
  peerOs: 'Linux',
  ...overrides,
});

describe('toProgressTransfer', () => {
  describe('success', () => {
    it('reports no percentage before the file has a size', () => {
      expect(toProgressTransfer(aLiveTransfer({ total: 0 }), IDLE).percent).toBe(0);
    });

    it('caps an unverified transfer at 99 percent', () => {
      expect(
        toProgressTransfer(aLiveTransfer({ transferred: 100, total: 100 }), IDLE).percent,
      ).toBe(99);
    });

    it('reports 100 percent once the file is verified', () => {
      expect(
        toProgressTransfer(aLiveTransfer({ transferred: 100, total: 100, verified: true }), IDLE)
          .percent,
      ).toBe(100);
    });
  });

  describe('invariants', () => {
    it('leaves the time left unknown while the speed is 0', () => {
      expect(toProgressTransfer(aLiveTransfer(), IDLE).timeLeft).toBeUndefined();
    });
  });
});
