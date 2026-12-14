import { describe, expect, it } from 'vitest';
import { roomConfigFrom } from './room-config.util';

describe('roomConfigFrom', () => {
  describe('success', () => {
    it('reads the room ttl from ROOM_TTL_MS', () => {
      expect(roomConfigFrom({ ROOM_TTL_MS: '60000' }).ttlMs).toBe(60_000);
    });
  });

  describe('invariants', () => {
    it('defaults to fifteen minutes when the binding is absent', () => {
      expect(roomConfigFrom({}).ttlMs).toBe(900_000);
    });
  });

  describe('regressions', () => {
    it('falls back to the default for a value that is not a number', () => {
      expect(roomConfigFrom({ ROOM_TTL_MS: 'soon' }).ttlMs).toBe(900_000);
    });

    it('falls back to the default for zero', () => {
      expect(roomConfigFrom({ ROOM_TTL_MS: '0' }).ttlMs).toBe(900_000);
    });

    it('falls back to the default for a negative value', () => {
      expect(roomConfigFrom({ ROOM_TTL_MS: '-5000' }).ttlMs).toBe(900_000);
    });
  });
});
