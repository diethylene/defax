import type { ChunkMapView } from '@web/core/interfaces/chunk-map-view.interface';
import type { StatusTone } from '@web/shared/types/status-tone.type';

/** Display strings and data the transfer screen shows. */
export interface TransferView {
  /** Action word shown in the heading. */
  readonly verb: 'Sending' | 'Receiving';
  /** Name of the file being moved. */
  readonly fileName: string;
  /** Hint under the heading about keeping the tab open. */
  readonly subtitle: string;
  /** Whole percentage of the file moved. */
  readonly percent: number;
  /** Label of the bytes moved tile. */
  readonly bytesLabel: 'Sent' | 'Received';
  /** Bytes moved and total size. */
  readonly bytes: string;
  /** Current throughput label. */
  readonly speed: string;
  /** Speed samples plotted in the sparkline. */
  readonly speedSamples: readonly number[];
  /** Description of the sparkline for screen readers. */
  readonly speedLabel: string;
  /** Estimated time left as mm:ss, or the unset value while unknown. */
  readonly timeLeft: string;
  /** Display label of the transfer route. */
  readonly route: string;
  /** Tone of the route status dot. */
  readonly routeTone: StatusTone;
  /** Chunk counts and cells of the transfer. */
  readonly chunks: ChunkMapView;
  /** Whether any chunk cell failed. */
  readonly chunksFailed: boolean;
  /** Chunk counts and size line, before the per-cell note. */
  readonly chunkSummary: string;
  /** Chunks grouped into each desktop map cell. */
  readonly desktopChunksPerCell: number;
  /** Chunks grouped into each phone map cell. */
  readonly phoneChunksPerCell: number;
  /** Note appended to the desktop chunk summary when cells are grouped, else empty. */
  readonly desktopCellNote: string;
  /** Note appended to the phone chunk summary when cells are grouped, else empty. */
  readonly phoneCellNote: string;
}
