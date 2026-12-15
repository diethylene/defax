import type { ChunkMapView } from '@web/core/interfaces/chunk-map-view.interface';
import type { ChunkCell } from '@web/shared/components/redesign/chunk-map/chunk-cell.interface';
import { formatClockTime } from '@web/shared/utils/format-clock-time.util';
import type { SpeedSample } from '@web/store/transfer-metrics/speed-sample.interface';

/** A chunk index paired with the clock reading that first covered it. */
interface AckReading {
  /** Zero-based chunk index. */
  readonly index: number;
  /** Clock reading of the first covering sample, in epoch milliseconds. */
  readonly at: number;
}

/** Running coverage of the history samples read so far. */
interface Coverage {
  /** Highest chunk count covered by the samples seen so far. */
  readonly covered: number;
  /** First covering clock readings in chunk index order. */
  readonly readings: readonly AckReading[];
}

/**
 * Counts the chunks covered by a byte position.
 * @param bytes Bytes moved.
 * @param total Total bytes in the file.
 * @param totalChunks Number of chunks the file spans.
 * @param chunkBytes Bytes per chunk.
 * @returns Chunks fully covered by `bytes`.
 */
const chunksIn = (bytes: number, total: number, totalChunks: number, chunkBytes: number): number =>
  bytes >= total ? totalChunks : Math.floor(bytes / chunkBytes);

/**
 * Finds the first history sample covering each chunk index.
 * @param history Progress samples in arrival order.
 * @param coveredChunks Chunks covered by each sample's transferred bytes.
 * @returns Clock reading of the first covering sample by chunk index.
 */
const ackReadings = (
  history: readonly SpeedSample[],
  coveredChunks: (sample: SpeedSample) => number,
): ReadonlyMap<number, number> =>
  new Map(
    history
      .reduce<Coverage>(
        (acc, sample) => {
          const covered = Math.max(acc.covered, coveredChunks(sample));
          const added = Array.from(
            { length: covered - acc.covered },
            (_, offset): AckReading => ({
              index: acc.covered + offset,
              at: sample.at,
            }),
          );
          return { covered, readings: [...acc.readings, ...added] };
        },
        { covered: 0, readings: [] },
      )
      .readings.map(({ index, at }): readonly [number, number] => [index, at]),
  );

/**
 * Builds an acked cell, stamping its ack time when known.
 * @param at Clock reading of the first covering sample, when one exists.
 * @returns An acked cell.
 */
const ackedCell = (at: number | undefined): ChunkCell => ({
  state: 'acked',
  ...(at === undefined ? {} : { ackedAt: formatClockTime(at) }),
});

/**
 * Builds one cell for a chunk index.
 * @param index Zero-based chunk index.
 * @param acked Number of acked chunks.
 * @param sent Number of sent chunks.
 * @param readings Clock reading of the first covering sample by chunk index.
 * @returns The chunk cell in its current state.
 */
const cellOf = (
  index: number,
  acked: number,
  sent: number,
  readings: ReadonlyMap<number, number>,
): ChunkCell => {
  if (index < acked) return ackedCell(readings.get(index));
  if (index < sent) return { state: 'in-flight' };
  return { state: 'queued' };
};

/**
 * Builds the chunk map view for a transfer snapshot.
 * @param input Total and transferred bytes, buffered bytes, chunk size, and history.
 * @returns Chunk counts and one cell per chunk.
 */
export const chunkMapOf = (input: {
  /** Total bytes in the file. */
  readonly total: number;
  /** Bytes moved so far. */
  readonly transferred: number;
  /** Bytes still queued in the data channel's send buffer. */
  readonly bufferedBytes: number;
  /** Bytes per chunk. */
  readonly chunkBytes: number;
  /** Progress samples of the current transfer. */
  readonly history: readonly SpeedSample[];
}): ChunkMapView => {
  const totalChunks = Math.ceil(input.total / input.chunkBytes);
  const acked = chunksIn(
    Math.max(0, input.transferred - input.bufferedBytes),
    input.total,
    totalChunks,
    input.chunkBytes,
  );
  const sent = chunksIn(input.transferred, input.total, totalChunks, input.chunkBytes);
  const readings = ackReadings(input.history, (sample) =>
    chunksIn(sample.transferred, input.total, totalChunks, input.chunkBytes),
  );
  return {
    chunkBytes: input.chunkBytes,
    totalChunks,
    acked,
    inFlight: sent - acked,
    queued: totalChunks - sent,
    cells: Array.from({ length: totalChunks }, (_, index) => cellOf(index, acked, sent, readings)),
  };
};
