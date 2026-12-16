import * as Result from 'effect/Result';
import { firstValueFrom } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { imageFromClipboard } from './clipboard-files.util';

/**
 * Builds a clipboard item fake with only the members the util reads.
 * @param types MIME types the item advertises.
 * @param getType Reader returning the blob for a type.
 * @returns Clipboard item fake.
 */
const clipboardItem = (
  types: readonly string[],
  getType: (type: string) => Promise<Blob>,
): Pick<ClipboardItem, 'types' | 'getType'> => ({ types, getType });

describe('imageFromClipboard', () => {
  describe('success', () => {
    it('picks the first image item and names it with the given time', async () => {
      const at = new Date(2026, 11, 16, 1, 15, 32);
      const png = new Blob(['png'], { type: 'image/png' });
      const jpeg = new Blob(['jpeg'], { type: 'image/jpeg' });
      const items = [
        clipboardItem(['text/plain'], () => Promise.resolve(new Blob())),
        clipboardItem(['image/png', 'text/html'], () => Promise.resolve(png)),
        clipboardItem(['image/jpeg'], () => Promise.resolve(jpeg)),
      ];

      const result = await firstValueFrom(imageFromClipboard(items, at));
      const name = Result.match(result, {
        onSuccess: (file) => file.name,
        onFailure: (error) => error._tag,
      });

      expect(name).toBe('Pasted Image 2026-12-16 01.15.32.png');
    });
  });

  describe('invariants', () => {
    it('returns ClipboardEmpty for text-only items', async () => {
      const at = new Date(2026, 11, 16, 1, 15, 32);
      const items = [clipboardItem(['text/plain'], () => Promise.resolve(new Blob()))];

      const result = await firstValueFrom(imageFromClipboard(items, at));

      expect(result).toEqual(Result.fail({ _tag: 'ClipboardEmpty' }));
    });
  });
});
