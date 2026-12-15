import { Subject } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { withElapsed } from './with-elapsed.util';

/**
 * Builds a fake clock whose reading can be moved.
 * @param start Initial reading in milliseconds.
 * @returns The clock function and a setter for its reading.
 */
const fakeClock = (
  start: number,
): { readonly now: () => number; readonly setTo: (reading: number) => void } => {
  const state = { reading: start };
  return {
    now: () => state.reading,
    setTo: (reading) => {
      state.reading = reading;
    },
  };
};

describe('withElapsed', () => {
  describe('success', () => {
    it('reports the clock difference between subscribe and each emission', () => {
      const clock = fakeClock(1_000);
      const source = new Subject<string>();
      const elapsed: { value: string; elapsedMs: number }[] = [];
      source.pipe(withElapsed(clock.now)).subscribe((item) => elapsed.push(item));

      clock.setTo(1_250);
      source.next('a');
      clock.setTo(1_500);
      source.next('b');

      expect(elapsed).toEqual([
        { value: 'a', elapsedMs: 250 },
        { value: 'b', elapsedMs: 500 },
      ]);
    });
  });

  describe('invariants', () => {
    it('counts each subscription from its own subscribe reading', () => {
      const clock = fakeClock(100);
      const source = new Subject<number>();
      const first: number[] = [];
      const second: number[] = [];
      source.pipe(withElapsed(clock.now)).subscribe(({ elapsedMs }) => first.push(elapsedMs));

      clock.setTo(140);
      source.next(1);
      clock.setTo(200);
      source.pipe(withElapsed(clock.now)).subscribe(({ elapsedMs }) => second.push(elapsedMs));
      clock.setTo(210);
      source.next(2);

      expect(first).toEqual([40, 110]);
      expect(second).toEqual([10]);
    });
  });
});
