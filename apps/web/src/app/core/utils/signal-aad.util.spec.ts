import { describe, expect, it } from 'vitest';
import { signalAad } from './signal-aad.util';

describe('signalAad', () => {
  describe('success', () => {
    it('length-prefixes the room, role and kind bytes', () => {
      expect(Array.from(signalAad('482913', 'initiator', 'file'))).toEqual([
        6, 0x34, 0x38, 0x32, 0x39, 0x31, 0x33, 9, 0x69, 0x6e, 0x69, 0x74, 0x69, 0x61, 0x74, 0x6f,
        0x72, 4, 0x66, 0x69, 0x6c, 0x65,
      ]);
    });
  });
});
