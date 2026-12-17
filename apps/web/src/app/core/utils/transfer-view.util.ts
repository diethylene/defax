import { UNSET_VALUE } from '@web/core/constants/unset-value.constant';
import type { ChunkMapView } from '@web/core/interfaces/chunk-map-view.interface';
import type { ProgressTransfer } from '@web/core/interfaces/progress-transfer.interface';
import type { TransferMode, TransferRoute } from '@web/core/interfaces/transfer.interface';
import type { TransferView } from '@web/core/interfaces/transfer-view.interface';
import { transferRouteLabel } from '@web/core/mappings/transfer-route-label.mapping';
import type { SparkSample } from '@web/shared/components/redesign/sparkline/spark-sample.interface';
import type { StatusTone } from '@web/shared/types/status-tone.type';
import { cellsFor } from '@web/shared/utils/cells-for.util';
import { formatByteRate } from '@web/shared/utils/format-byte-rate.util';
import { formatDuration } from '@web/shared/utils/format-duration.util';
import { formatFileSize } from '@web/shared/utils/format-file-size.util';
import * as Option from 'effect/Option';

/** Cells the desktop chunk map shows before grouping chunks per cell. */
const DESKTOP_MAP_CELLS = 64 * 12;

/** Cells the phone chunk map shows before grouping chunks per cell. */
const PHONE_MAP_CELLS = 32 * 8;

/** Action word and bytes label shown for each flow. */
const MODE_COPY = {
  send: { verb: 'Sending', bytesLabel: 'Sent' },
  receive: { verb: 'Receiving', bytesLabel: 'Received' },
} as const satisfies Record<
  TransferMode,
  { readonly verb: TransferView['verb']; readonly bytesLabel: TransferView['bytesLabel'] }
>;

/** Hint shown under the heading, keyed by whether the file is being verified. */
const SUBTITLE = {
  true: 'Checking the fingerprint. Keep this tab open.',
  false: 'Keep this tab open until it finishes.',
} as const satisfies Record<`${boolean}`, string>;

/** Dot tone for each transfer route. */
const ROUTE_TONE = {
  direct: 'success',
  relay: 'warning',
} as const satisfies Record<TransferRoute, StatusTone>;

/** Note appended to a chunk summary, keyed by whether chunks are grouped per cell. */
const CELL_NOTE = {
  true: (perCell: number): string => ` \u00b7 ${perCell} per Cell`,
  false: (_perCell: number): string => '',
} as const satisfies Record<`${boolean}`, (perCell: number) => string>;

/**
 * Computes the mean speed of the samples.
 * @param samples Speed sample values.
 * @returns Mean speed in bytes per second.
 */
const averageOf = (samples: readonly number[]): number =>
  samples.reduce((sum, sample) => sum + sample, 0) / samples.length;

/**
 * Computes the highest speed of the samples.
 * @param samples Speed sample values.
 * @returns Peak speed in bytes per second.
 */
const peakOf = (samples: readonly number[]): number => Math.max(...samples);

/**
 * Describes the sparkline samples for screen readers.
 * @param samples Speed sample values.
 * @returns Average and peak speed text, or the empty note when there are no samples.
 */
const speedLabelOf = (samples: readonly number[]): string =>
  Option.match(Option.fromUndefinedOr(samples.at(0)), {
    onNone: (): string => 'Speed over the last 60 seconds, no samples yet',
    onSome: (): string =>
      `Speed over the last 60 seconds, average ${formatByteRate(averageOf(samples))}, peak ${formatByteRate(peakOf(samples))}`,
  });

/**
 * Formats the estimated time left as mm:ss.
 * @param timeLeft Estimated seconds left, or undefined while the speed is unknown.
 * @returns Time left label, or the unset value.
 */
const timeLeftOf = (timeLeft: number | undefined): string =>
  Option.match(Option.fromUndefinedOr(timeLeft), {
    onNone: (): string => UNSET_VALUE,
    onSome: (seconds): string => formatDuration(Math.ceil(seconds) * 1000, 'clock'),
  });

/**
 * Formats the chunk counts and size line.
 * @param chunks Chunk counts of the transfer.
 * @returns Chunk summary text before the per-cell note.
 */
const chunkSummaryOf = (chunks: ChunkMapView): string =>
  `${chunks.acked} of ${chunks.totalChunks} \u00b7 ${formatFileSize(chunks.chunkBytes)} Each`;

/**
 * Formats the per-cell note for a chunk grouping.
 * @param perCell Chunks grouped into each cell.
 * @returns Note appended to the chunk summary, or empty when chunks are not grouped.
 */
const cellNoteOf = (perCell: number): string => CELL_NOTE[`${perCell > 1}`](perCell);

/**
 * Builds the display view of the running transfer for a flow.
 * @param mode Role of this peer in the transfer.
 * @param progress Progress values of the running transfer.
 * @param history Speed samples of the running transfer.
 * @param chunks Chunk counts and cells of the running transfer.
 * @returns Display strings and data the transfer screen shows.
 */
export const toTransferView = (
  mode: TransferMode,
  progress: ProgressTransfer,
  history: readonly SparkSample[],
  chunks: ChunkMapView,
): TransferView => {
  const copy = MODE_COPY[mode];
  const speedSamples = history.map((sample) => sample.value);
  const desktopChunksPerCell = cellsFor(chunks.totalChunks, DESKTOP_MAP_CELLS);
  const phoneChunksPerCell = cellsFor(chunks.totalChunks, PHONE_MAP_CELLS);

  return {
    verb: copy.verb,
    fileName: progress.fileName,
    subtitle: SUBTITLE[`${progress.verifying}`],
    percent: progress.percent,
    bytesLabel: copy.bytesLabel,
    bytes: `${formatFileSize(progress.sent)} / ${formatFileSize(progress.total)}`,
    speed: formatByteRate(progress.speed),
    speedSamples,
    speedLabel: speedLabelOf(speedSamples),
    timeLeft: timeLeftOf(progress.timeLeft),
    route: transferRouteLabel[progress.route],
    routeTone: ROUTE_TONE[progress.route],
    chunks,
    chunksFailed: chunks.cells.some((cell) => cell.state === 'failed'),
    chunkSummary: chunkSummaryOf(chunks),
    desktopChunksPerCell,
    phoneChunksPerCell,
    desktopCellNote: cellNoteOf(desktopChunksPerCell),
    phoneCellNote: cellNoteOf(phoneChunksPerCell),
  };
};
