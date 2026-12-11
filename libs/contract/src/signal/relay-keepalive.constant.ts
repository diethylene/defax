/** Keepalive windows both ends of a relay socket agree on. */
export const RELAY_KEEPALIVE = {
  /** Milliseconds between keepalive pings the client sends on its relay socket. */
  pingMs: 5_000,
  /** Milliseconds without an answered ping before a socket counts as lost. */
  staleMs: 15_000,
  /** Milliseconds between stale checks while both roles are connected. */
  checkMs: 5_000,
} as const;
