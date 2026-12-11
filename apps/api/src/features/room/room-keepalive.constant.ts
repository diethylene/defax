/** Relay keepalive windows for a room. */
export const ROOM_KEEPALIVE = {
  /** Milliseconds between stale checks while both roles are connected. */
  checkMs: 5_000,
  /** Milliseconds without an answered ping before a socket counts as stale. */
  staleMs: 15_000,
} as const;
