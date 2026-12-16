import * as Result from 'effect/Result';
import { catchError, defer, from, map, type Observable, of } from 'rxjs';

/** Why sharing text did not complete. */
export type ShareError =
  | { readonly _tag: 'ShareDismissed' }
  | { readonly _tag: 'ShareFailed'; readonly cause: unknown };

/**
 * Checks whether a browser error is the share sheet dismissal.
 * @param error Error thrown by the share call.
 * @returns Whether the share sheet was dismissed.
 */
const isAbortError = (error: unknown): boolean =>
  error instanceof DOMException && error.name === 'AbortError';

/**
 * Builds the failed share result for a rejection cause.
 * @param cause Error thrown by the share call.
 * @returns Failed share result tagged with the cause.
 */
const shareFailure = (cause: unknown): Result.Result<void, ShareError> =>
  Result.fail(isAbortError(cause) ? { _tag: 'ShareDismissed' } : { _tag: 'ShareFailed', cause });

/**
 * Checks whether the browser can share plain text.
 * @param nav Navigator slice exposing the Web Share members.
 * @returns Whether sharing text is supported.
 */
export const canShareText = (nav: Partial<Pick<Navigator, 'share' | 'canShare'>>): boolean => {
  if (nav.share === undefined) return false;
  return nav.canShare?.({ text: '' }) ?? true;
};

/**
 * Opens the browser share sheet with the given text.
 * @param nav Navigator slice exposing the Web Share member.
 * @param text Text to share.
 * @returns Observable emitting success, ShareDismissed, or ShareFailed.
 */
export const shareText = (
  nav: Pick<Navigator, 'share'>,
  text: string,
): Observable<Result.Result<void, ShareError>> =>
  defer(() => from(nav.share({ text }))).pipe(
    map((): Result.Result<void, ShareError> => Result.succeed(undefined)),
    catchError((error: unknown) => of(shareFailure(error))),
  );
