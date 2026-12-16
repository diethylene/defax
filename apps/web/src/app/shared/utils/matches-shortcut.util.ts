/** Keyboard event members the shortcut matcher reads. */
type ShortcutEvent = Pick<KeyboardEvent, 'key' | 'metaKey' | 'ctrlKey' | 'altKey' | 'shiftKey'>;

/** Modifier key names understood by the shortcut matcher. */
const MODIFIERS = ['Mod', 'Shift', 'Alt'] as const;

/** One modifier key name understood by the shortcut matcher. */
type Modifier = (typeof MODIFIERS)[number];

/**
 * Checks whether a key name is a shortcut modifier.
 * @param key Key name from a shortcut.
 * @returns Whether the key names a modifier.
 */
const isModifierKey = (key: string): key is Modifier =>
  MODIFIERS.some((modifier) => modifier === key);

/** Checks whether each modifier is pressed as the shortcut requires it. */
const modifierDown: Readonly<Record<Modifier, (event: ShortcutEvent, mac: boolean) => boolean>> = {
  Mod: (event, mac) => (mac ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey),
  Shift: (event) => event.shiftKey,
  Alt: (event) => event.altKey,
};

/** Checks whether each modifier is up because the shortcut does not list it. */
const modifierUp: Readonly<Record<Modifier, (event: ShortcutEvent) => boolean>> = {
  Mod: (event) => !event.metaKey && !event.ctrlKey,
  Shift: (event) => !event.shiftKey,
  Alt: (event) => !event.altKey,
};

/**
 * Checks whether a key event matches a shortcut's key names.
 * @param event Key event to test.
 * @param keys Shortcut key names: Mod, Shift, Alt, then one key.
 * @param mac Whether the platform uses macOS modifiers.
 * @returns Whether the event matches the shortcut.
 */
export const matchesShortcut = (
  event: ShortcutEvent,
  keys: readonly string[],
  mac: boolean,
): boolean => {
  const modifierKeys = keys.filter(isModifierKey);
  const [mainKey, ...otherKeys] = keys.filter((key) => !isModifierKey(key));
  return (
    mainKey !== undefined &&
    otherKeys.length === 0 &&
    event.key.toLowerCase() === mainKey.toLowerCase() &&
    MODIFIERS.every((modifier) =>
      modifierKeys.includes(modifier)
        ? modifierDown[modifier](event, mac)
        : modifierUp[modifier](event),
    )
  );
};
