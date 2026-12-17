import type { Meta, StoryObj } from '@storybook/angular-vite';
import type { ChunkCell } from './chunk-cell.interface';
import { ChunkMapComponent } from './chunk-map.component';

/**
 * Builds an ack time for one chunk index.
 * @param index Zero-based chunk index.
 * @returns Stable ack time label in `HH:mm:ss.SSS` form.
 */
const ackTime = (index: number): string => {
  const minutes = 4 + Math.floor(index / 60);
  const seconds = index % 60;
  return `12:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.000`;
};

/**
 * Builds acknowledged chunks.
 * @param count Number of chunks.
 * @param offset Zero-based index of the first chunk.
 * @returns Acknowledged chunks with ack times.
 */
const ackedChunks = (count: number, offset = 0): readonly ChunkCell[] =>
  Array.from({ length: count }, (_, index) => ({
    state: 'acked',
    ackedAt: ackTime(offset + index),
  }));

/**
 * Builds in-flight chunks.
 * @param count Number of chunks.
 * @returns In-flight chunks.
 */
const inFlightChunks = (count: number): readonly ChunkCell[] =>
  Array.from({ length: count }, () => ({ state: 'in-flight' }));

/**
 * Builds queued chunks.
 * @param count Number of chunks.
 * @returns Queued chunks.
 */
const queuedChunks = (count: number): readonly ChunkCell[] =>
  Array.from({ length: count }, () => ({ state: 'queued' }));

/**
 * Builds failed chunks.
 * @param count Number of chunks.
 * @returns Failed chunks.
 */
const failedChunks = (count: number): readonly ChunkCell[] =>
  Array.from({ length: count }, () => ({ state: 'failed' }));

/** Chunks for an in-progress send with the current cell and in-flight cells orange. */
const inProgressChunks: readonly ChunkCell[] = [
  ...ackedChunks(476),
  ...inFlightChunks(12),
  ...queuedChunks(283),
];

/** Chunks for a receive in progress whose current cell is still queued. */
const receivingChunks: readonly ChunkCell[] = [...ackedChunks(476), ...queuedChunks(295)];

/** Chunks for a transfer with failures. */
const withFailuresChunks: readonly ChunkCell[] = [
  ...ackedChunks(120),
  ...failedChunks(2),
  ...ackedChunks(180, 122),
  ...inFlightChunks(8),
  ...ackedChunks(100, 310),
  ...failedChunks(1),
  ...queuedChunks(360),
];

/** Chunks grouped three per cell into 32 columns for mobile. */
const mobileChunks: readonly ChunkCell[] = [
  ...ackedChunks(360),
  { state: 'acked', ackedAt: ackTime(360) },
  { state: 'failed' },
  { state: 'acked', ackedAt: ackTime(362) },
  ...inFlightChunks(9),
  ...ackedChunks(396, 372),
];

/** Chunks for a complete transfer. */
const completeChunks: readonly ChunkCell[] = ackedChunks(771);

/** Chunk map in progress, receiving, failed, grouped, and complete states. */
const meta: Meta<ChunkMapComponent> = {
  title: 'Redesign/ChunkMap',
  component: ChunkMapComponent,
  tags: ['autodocs'],
  render: (args) => ({
    props: args,
    template:
      '<div class="max-w-3xl p-4"><app-chunk-map [chunks]="chunks" [columns]="columns" [chunksPerCell]="chunksPerCell" [chunkBytes]="chunkBytes" [legend]="legend" [rowHeight]="rowHeight" [stepWindow]="stepWindow"></app-chunk-map></div>',
  }),
  args: {
    chunks: inProgressChunks,
    columns: 64,
    chunksPerCell: 1,
    chunkBytes: 65536,
    legend: 'top',
    rowHeight: 12,
    stepWindow: 1000,
  },
};

export default meta;
/** One chunk map story. */
type Story = StoryObj<ChunkMapComponent>;

/** Transfer in progress with the current cell and in-flight cells orange. */
export const InProgress: Story = {};

/** Receive in progress with the current cell orange after the acked cells. */
export const Receiving: Story = { args: { chunks: receivingChunks } };

/** Transfer with failed chunks. */
export const WithFailures: Story = { args: { chunks: withFailuresChunks } };

/** Mobile grouping of three chunks per cell into 32 columns. */
export const MobileGrouping: Story = {
  args: {
    chunks: mobileChunks,
    columns: 32,
    chunksPerCell: 3,
  },
  render: (args) => ({
    props: args,
    template:
      '<div class="w-80 p-4"><app-chunk-map [chunks]="chunks" [columns]="columns" [chunksPerCell]="chunksPerCell" [chunkBytes]="chunkBytes" [legend]="legend" [rowHeight]="rowHeight" [stepWindow]="stepWindow"></app-chunk-map></div>',
  }),
};

/** Legend below the map. */
export const LegendBottom: Story = { args: { legend: 'bottom' } };

/** Legend hidden. */
export const LegendNone: Story = { args: { legend: 'none' } };

/** Transfer complete. */
export const Complete: Story = { args: { chunks: completeChunks } };
