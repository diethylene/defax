import { map, type Observable, startWith, switchMap, take, timer } from 'rxjs';

/**
 * Emits once when the source stays silent for `ms`, counting from subscription.
 * @param ms Milliseconds of silence that count as idle.
 * @returns Operator turning a stream into its idle signal.
 */
export const idleAfter =
  (ms: number) =>
  <T>(source: Observable<T>): Observable<void> =>
    source.pipe(
      startWith(undefined),
      switchMap(() => timer(ms)),
      take(1),
      map(() => undefined),
    );
