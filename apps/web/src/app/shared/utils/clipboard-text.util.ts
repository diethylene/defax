import * as Result from 'effect/Result';
import { catchError, defer, from, map, type Observable, of } from 'rxjs';
import type { ClipboardReadError } from '../types/clipboard-read-error.type';

/**
 * Checks whether the browser can read text from the clipboard.
 * @param clipboard Clipboard API, or undefined when unavailable.
 * @returns Whether reading text from the clipboard is supported.
 */
export const canReadClipboardText = (clipboard: Clipboard | undefined): clipboard is Clipboard =>
  clipboard !== undefined && typeof clipboard.readText === 'function';

/**
 * Reads text from the clipboard.
 * @param clipboard Clipboard API to read from.
 * @returns Observable emitting the text or a clipboard error.
 */
export const clipboardText = (
  clipboard: Clipboard,
): Observable<Result.Result<string, ClipboardReadError>> =>
  defer(() =>
    from(clipboard.readText()).pipe(
      map(
        (text): Result.Result<string, ClipboardReadError> =>
          text.trim() === '' ? Result.fail({ _tag: 'ClipboardEmpty' }) : Result.succeed(text),
      ),
      catchError(
        (): Observable<Result.Result<string, ClipboardReadError>> =>
          of(Result.fail<ClipboardReadError>({ _tag: 'ClipboardDenied' })),
      ),
    ),
  );
