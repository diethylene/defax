import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { chunkMapOf } from './chunk-map.util';

/** Chunk map input type under test. */
type ChunkMapInput = Parameters<typeof chunkMapOf>[0];

/**
 * Builds a chunk map input, overriding only the fields a test is about.
 * @param overrides Fields to replace on the default input.
 * @returns A valid chunk map input.
 */
const aMapInput = (overrides: Partial<ChunkMapInput> = {}): ChunkMapInput => ({
  total: 1_000,
  fallbackTotal: 0,
  transferred: 0,
  bufferedBytes: 0,
  chunkBytes: 100,
  history: [],
  ...overrides,
});

/** Arbitrary valid chunk map inputs for invariant checks. */
const inputArb: fc.Arbitrary<ChunkMapInput> = fc.record({
  total: fc.integer({ min: 0, max: 1_000 }),
  fallbackTotal: fc.integer({ min: 0, max: 1_000 }),
  transferred: fc.integer({ min: 0, max: 1_000 }),
  bufferedBytes: fc.integer({ min: 0, max: 500 }),
  chunkBytes: fc.integer({ min: 1, max: 100 }),
  history: fc.array(
    fc.record({
      at: fc.integer({ min: 0, max: 1_000_000 }),
      transferred: fc.integer({ min: 0, max: 1_000 }),
      speed: fc.integer({ min: 0, max: 1_000_000 }),
    }),
    { maxLength: 5 },
  ),
});

describe('chunkMapOf', () => {
  describe('success', () => {
    it('counts chunks buffered on a sender as in flight', () => {
      const view = chunkMapOf(aMapInput({ transferred: 450, bufferedBytes: 120 }));

      expect(view).toMatchObject({
        chunkBytes: 100,
        totalChunks: 10,
        acked: 3,
        inFlight: 1,
        queued: 6,
      });
      expect(view.cells.map((cell) => cell.state)).toEqual([
        'acked',
        'acked',
        'acked',
        'in-flight',
        'queued',
        'queued',
        'queued',
        'queued',
        'queued',
        'queued',
      ]);
    });

    it('counts every sent chunk as acked on a receiver with no buffered bytes', () => {
      const view = chunkMapOf(aMapInput({ transferred: 450, bufferedBytes: 0 }));

      expect(view).toMatchObject({ acked: 4, inFlight: 0, queued: 6 });
    });

    it('counts the final partial chunk as one chunk', () => {
      const view = chunkMapOf(aMapInput({ total: 250, transferred: 200 }));

      expect(view).toMatchObject({ totalChunks: 3, acked: 2, inFlight: 0, queued: 1 });
    });

    it('reports every chunk as acked when the transfer is complete', () => {
      const view = chunkMapOf(aMapInput({ total: 250, transferred: 250 }));

      expect(view).toMatchObject({ totalChunks: 3, acked: 3, inFlight: 0, queued: 0 });
      expect(view.cells.map((cell) => cell.state)).toEqual(['acked', 'acked', 'acked']);
    });

    it('stamps acked cells with the first history sample covering them', () => {
      const firstAt = new Date(2026, 0, 1, 12, 10, 51, 310).getTime();
      const secondAt = new Date(2026, 0, 1, 12, 11, 2, 5).getTime();
      const thirdAt = new Date(2026, 0, 1, 12, 12, 0, 0).getTime();

      const view = chunkMapOf(
        aMapInput({
          total: 500,
          transferred: 400,
          history: [
            { at: firstAt, transferred: 100, speed: 1_000 },
            { at: secondAt, transferred: 300, speed: 2_000 },
            { at: thirdAt, transferred: 400, speed: 1_000 },
          ],
        }),
      );

      expect(view.cells).toEqual([
        { state: 'acked', ackedAt: '12:10:51.310' },
        { state: 'acked', ackedAt: '12:11:02.005' },
        { state: 'acked', ackedAt: '12:11:02.005' },
        { state: 'acked', ackedAt: '12:12:00.000' },
        { state: 'queued' },
      ]);
    });

    it('omits ackedAt for acked chunks no history sample covers', () => {
      const at = new Date(2026, 0, 1, 12, 0, 0, 0).getTime();

      const view = chunkMapOf(
        aMapInput({
          total: 200,
          transferred: 200,
          history: [{ at, transferred: 100, speed: 1_000 }],
        }),
      );

      expect(view.cells).toEqual([{ state: 'acked', ackedAt: '12:00:00.000' }, { state: 'acked' }]);
    });
  });

  describe('invariants', () => {
    it('keeps acked plus in flight plus queued equal to the total chunks', () => {
      fc.assert(
        fc.property(inputArb, (input) => {
          const view = chunkMapOf(input);

          expect(view.acked + view.inFlight + view.queued).toBe(view.totalChunks);
          expect(view.cells).toHaveLength(view.totalChunks);
        }),
        { seed: 42 },
      );
    });
  });
});
