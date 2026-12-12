import type { InputMask } from '@web/shared/types/input-mask.type';

/**
 * Maps a caret across a reformat by masking the text before it.
 * @param mask Mask that produced the reformatted text.
 * @param raw Text before the reformat.
 * @param caret Caret index in the raw text.
 * @returns Caret index in the masked text.
 */
export const mapCaret = (mask: InputMask, raw: string, caret: number): number => {
  throw new Error(`mapCaret is not implemented: ${mask(raw)} ${caret}`);
};
