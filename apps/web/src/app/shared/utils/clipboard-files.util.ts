import * as Result from 'effect/Result';
import { catchError, defer, from, map, type Observable, of } from 'rxjs';

/** Why reading an image from the clipboard failed. */
export type ClipboardFileError =
  | { readonly _tag: 'ClipboardDenied' }
  | { readonly _tag: 'ClipboardEmpty' };

/**
 * Builds a failed clipboard result.
 * @param error Why the clipboard read failed.
 * @returns Failed result for the clipboard read.
 */
export const clipboardFailure = (
  error: ClipboardFileError,
): Result.Result<File, ClipboardFileError> => Result.fail(error);

/**
 * Reads the files carried by a clipboard data transfer.
 * @param dataTransfer Clipboard data transfer, or null when absent.
 * @returns Files in the transfer, in order.
 */
export const filesFromDataTransfer = (dataTransfer: DataTransfer | null): readonly File[] => {
  if (dataTransfer === null) return [];
  const itemFiles = Array.from(dataTransfer.items)
    .filter((item) => item.kind === 'file')
    .map((item) => item.getAsFile())
    .filter((file): file is File => file !== null);
  if (itemFiles.length > 0) return itemFiles;
  return Array.from(dataTransfer.files);
};

/**
 * Pads a date part to two digits.
 * @param value Number to pad.
 * @returns Two-digit decimal string.
 */
const pad2 = (value: number): string => String(value).padStart(2, '0');

/**
 * Reads the file extension from a MIME type's subtype.
 * @param type MIME type such as image/png.
 * @returns Subtype used as the extension.
 */
const extensionFor = (type: string): string => {
  const subtype = type.split('/')[1] ?? '';
  return subtype === '' ? 'png' : subtype;
};

/**
 * Builds the file name for an image pasted from the clipboard.
 * @param type MIME type of the pasted image.
 * @param at Time the image was pasted.
 * @returns Name such as Pasted Image 2026-12-16 01.15.32.png.
 */
export const pastedImageName = (type: string, at: Date): string => {
  const date = `${at.getFullYear()}-${pad2(at.getMonth() + 1)}-${pad2(at.getDate())}`;
  const time = `${pad2(at.getHours())}.${pad2(at.getMinutes())}.${pad2(at.getSeconds())}`;
  return `Pasted Image ${date} ${time}.${extensionFor(type)}`;
};

/**
 * Reads the first image file from clipboard items.
 * @param items Clipboard items to search.
 * @param at Time used in the pasted file name.
 * @returns Observable emitting the image file or a clipboard error.
 */
export const imageFromClipboard = (
  items: readonly Pick<ClipboardItem, 'types' | 'getType'>[],
  at: Date,
): Observable<Result.Result<File, ClipboardFileError>> => {
  const [first] = items.flatMap((item) =>
    item.types.filter((type) => type.startsWith('image/')).map((type) => ({ item, type })),
  );
  if (first === undefined) return of(clipboardFailure({ _tag: 'ClipboardEmpty' }));
  return defer(() =>
    from(first.item.getType(first.type)).pipe(
      map(
        (blob): Result.Result<File, ClipboardFileError> =>
          Result.succeed(new File([blob], pastedImageName(first.type, at), { type: first.type })),
      ),
      catchError(() => of(clipboardFailure({ _tag: 'ClipboardDenied' }))),
    ),
  );
};
