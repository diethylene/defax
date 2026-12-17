/** Keyboard shortcuts listed on the Help page, in display order. */
export const KEYBOARD_SHORTCUTS = [
  { label: 'Choose File', keys: ['Mod', 'O'] },
  { label: 'Paste File', keys: ['Mod', 'V'] },
  { label: 'Copy Code', keys: ['Mod', 'C'] },
  { label: 'Hold to Accept', keys: ['Enter'] },
  { label: 'Cancel or Decline', keys: ['Escape'] },
] as const satisfies readonly { readonly label: string; readonly keys: readonly string[] }[];
