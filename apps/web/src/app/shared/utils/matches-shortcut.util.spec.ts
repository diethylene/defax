import { describe, expect, it } from 'vitest';
import { matchesShortcut } from './matches-shortcut.util';

/** Builds the keyboard event slice the matcher reads. */
const keyEvent = (
  overrides: Partial<
    Pick<KeyboardEvent, 'key' | 'metaKey' | 'ctrlKey' | 'altKey' | 'shiftKey'>
  > = {},
): Pick<KeyboardEvent, 'key' | 'metaKey' | 'ctrlKey' | 'altKey' | 'shiftKey'> => ({
  key: 'o',
  metaKey: false,
  ctrlKey: false,
  altKey: false,
  shiftKey: false,
  ...overrides,
});

describe('matchesShortcut', () => {
  const modO = ['Mod', 'O'] as const;

  describe('success', () => {
    it('matches Mod+O with metaKey on Mac', () => {
      expect(matchesShortcut(keyEvent({ metaKey: true }), modO, true)).toBe(true);
    });

    it('matches Mod+O with ctrlKey elsewhere', () => {
      expect(matchesShortcut(keyEvent({ ctrlKey: true }), modO, false)).toBe(true);
    });
  });

  describe('invariants', () => {
    it('rejects Mod+O when both metaKey and ctrlKey are pressed on Mac', () => {
      expect(matchesShortcut(keyEvent({ metaKey: true, ctrlKey: true }), modO, true)).toBe(false);
    });

    it('rejects Mod+O when both metaKey and ctrlKey are pressed elsewhere', () => {
      expect(matchesShortcut(keyEvent({ metaKey: true, ctrlKey: true }), modO, false)).toBe(false);
    });
  });
});
