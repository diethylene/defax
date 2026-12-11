import { type MonoTypeOperatorFunction, type Observable, scan, startWith, takeWhile } from 'rxjs';

/**
 * Turns byte lengths into a running total, completing once it reaches the limit.
 * @param limit Byte total the stream stops at, counted from zero.
 * @returns Operator emitting the running total, zero included.
 */
export const bytesUpTo =
  (limit: number): MonoTypeOperatorFunction<number> =>
  (source: Observable<number>) =>
    source.pipe(
      scan((total, byteLength) => total + byteLength, 0),
      startWith(0),
      takeWhile((total) => total < limit, true),
    );
