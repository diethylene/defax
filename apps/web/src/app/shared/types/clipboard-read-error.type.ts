/** Why a clipboard read failed. */
export type ClipboardReadError =
  | { readonly _tag: 'ClipboardDenied' }
  | { readonly _tag: 'ClipboardEmpty' };
