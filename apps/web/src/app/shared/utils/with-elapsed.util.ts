import { defer, map, type Observable } from 'rxjs';

/** A value paired with the milliseconds elapsed since subscription. */
export interface Elapsed<T> {
  /** The emitted value. */
  readonly value: T;
  /** Milliseconds between subscription and this emission. */
  readonly elapsedMs: number;
}

/**
 * Stamps each emission with the milliseconds elapsed since subscription.
 * @param now Clock returning milliseconds, read on subscribe and on each emission.
 * @returns Operator pairing each value with its elapsed time.
 */
export const withElapsed =
  (now: () => number) =>
  <T>(source: Observable<T>): Observable<Elapsed<T>> =>
    defer(() => {
      const startedAt = now();
      return source.pipe(map((value): Elapsed<T> => ({ value, elapsedMs: now() - startedAt })));
    });
