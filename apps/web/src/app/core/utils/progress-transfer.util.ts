import type { TransferMetricsState } from '@web/store/transfer-metrics/transfer-metrics.reducer';
import * as Match from 'effect/Match';
import type { LiveTransfer } from '../interfaces/live-transfer.interface';
import type { ProgressTransfer } from '../interfaces/progress-transfer.interface';

/** Bytes a metrics sample reports, or none before the first sample. */
interface SampledBytes {
  /** Bytes moved when the sample was taken. */
  readonly transferred: number;
  /** Total bytes in the file when the sample was taken. */
  readonly total: number;
}

/** Bytes reported before a transfer reports its first byte. */
const NO_SAMPLE: SampledBytes = { transferred: 0, total: 0 };

/**
 * Reads the bytes a sample reports.
 * @param sample Latest metrics sample, or Idle before the first one.
 * @returns Bytes moved and total bytes at the sample, or zeros before it.
 */
const sampledBytes = (sample: TransferMetricsState['sample']): SampledBytes =>
  Match.value(sample).pipe(
    Match.when({ _tag: 'Idle' }, () => NO_SAMPLE),
    Match.when({ _tag: 'Sampled' }, ({ transferred, total }) => ({ transferred, total })),
    Match.exhaustive,
  );

/**
 * Reads the speed a sample reports.
 * @param sample Latest metrics sample, or Idle before the first one.
 * @returns Bytes per second, or 0 before the first sample.
 */
const sampledSpeed = (sample: TransferMetricsState['sample']): number =>
  Match.value(sample).pipe(
    Match.when({ _tag: 'Idle' }, () => 0),
    Match.when({ _tag: 'Sampled' }, ({ speed }) => speed),
    Match.exhaustive,
  );

/**
 * Derives the whole percentage moved from the live byte counts.
 * @param live Live bytes and hash state of the transfer.
 * @returns 100 once verified, 0 without a size, else rounded and capped below 100.
 */
const percentOf = (live: LiveTransfer): number =>
  Match.value(live).pipe(
    Match.when({ verified: true }, () => 100),
    Match.when({ total: 0 }, () => 0),
    Match.orElse(({ total, transferred }) => Math.min(99, Math.round((transferred / total) * 100))),
  );

/**
 * Estimates the seconds left at the current speed.
 * @param total Total bytes in the file.
 * @param sent Bytes moved so far.
 * @param speed Bytes per second.
 * @returns Seconds left, or undefined while the speed is unknown.
 */
const timeLeftOf = (total: number, sent: number, speed: number): number | undefined => {
  if (speed <= 0) {
    return undefined;
  }
  return (total - sent) / speed;
};

/**
 * Builds the progress view from a live transfer and the latest sample.
 * @param live Live bytes, route and peer of the running transfer.
 * @param sample Latest metrics sample, or Idle before the first one.
 * @returns Values shown while the transfer runs.
 */
export const toProgressTransfer = (
  live: LiveTransfer,
  sample: TransferMetricsState['sample'],
): ProgressTransfer => {
  const { transferred, total } = sampledBytes(sample);
  const speed = sampledSpeed(sample);

  return {
    fileName: live.fileName,
    peerBrowser: live.peerBrowser,
    peerOs: live.peerOs,
    percent: percentOf(live),
    sent: transferred,
    total,
    speed,
    timeLeft: timeLeftOf(total, transferred, speed),
    route: live.route ?? 'direct',
    verifying: live.verifying,
  };
};
