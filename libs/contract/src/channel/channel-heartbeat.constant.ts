/** Heartbeat windows both peers keep on the data channel. */
export const CHANNEL_HEARTBEAT = {
  /** Milliseconds between heartbeat frames each peer sends. */
  pingMs: 2_000,
  /** Milliseconds without any inbound frame before the peer counts as lost. */
  idleMs: 10_000,
} as const;
