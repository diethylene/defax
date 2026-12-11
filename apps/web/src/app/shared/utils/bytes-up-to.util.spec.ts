import fc from 'fast-check';
import { lastValueFrom, type Observable, of, Subject, toArray } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { bytesUpTo } from './bytes-up-to.util';

/**
 * Collects the running totals a stream emits.
 * @param stream Stream of byte totals.
 * @returns The totals, in emission order.
 */
const totalsOf = (stream: Observable<number>): Promise<number[]> =>
  lastValueFrom(stream.pipe(toArray()));

/**
 * Works out the total after every byte length.
 * @param byteLengths Chunk lengths, in arrival order.
 * @returns Running total after each chunk.
 */
const runningTotals = (byteLengths: readonly number[]): readonly number[] =>
  byteLengths.map((_, index) =>
    byteLengths.slice(0, index + 1).reduce((sum, byteLength) => sum + byteLength, 0),
  );

describe('bytesUpTo', () => {
  describe('success', () => {
    it('adds each byte length to a total that starts at zero', async () => {
      await expect(totalsOf(of(10, 5).pipe(bytesUpTo(100)))).resolves.toEqual([0, 10, 15]);
    });
  });

  describe('invariants', () => {
    it('completes once the total reaches the limit', () => {
      const source = new Subject<number>();
      const totals: number[] = [];
      const completions: true[] = [];
      source.pipe(bytesUpTo(20)).subscribe({
        next: (total) => totals.push(total),
        complete: () => completions.push(true),
      });

      source.next(10);
      source.next(10);
      source.next(10);

      expect(totals).toEqual([0, 10, 20]);
      expect(completions).toEqual([true]);
    });

    it('stops at the first total that reaches the limit', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 1, max: 50 }),
          fc.array(fc.integer({ min: 1, max: 20 }), { minLength: 1, maxLength: 12 }),
          (limit, byteLengths) => {
            const prefixTotals = runningTotals(byteLengths);
            const reached = prefixTotals.findIndex((total) => total >= limit);
            const expectedTotals =
              reached === -1 ? [0, ...prefixTotals] : [0, ...prefixTotals.slice(0, reached + 1)];

            const totals: number[] = [];
            const completions: true[] = [];
            of(...byteLengths)
              .pipe(bytesUpTo(limit))
              .subscribe({
                next: (total) => totals.push(total),
                complete: () => completions.push(true),
              });

            return totals.join(',') === expectedTotals.join(',') && completions.length === 1;
          },
        ),
        { seed: 42 },
      );
    });
  });

  describe('regressions', () => {
    it('completes a silent stream for a zero limit', () => {
      const source = new Subject<number>();
      const totals: number[] = [];
      const completions: true[] = [];
      source.pipe(bytesUpTo(0)).subscribe({
        next: (total) => totals.push(total),
        complete: () => completions.push(true),
      });

      expect(totals).toEqual([0]);
      expect(completions).toEqual([true]);
    });
  });
});
