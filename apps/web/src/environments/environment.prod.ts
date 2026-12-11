import type { Environment } from './environment.interface';

/** Settings for production builds. */
export const environment: Environment = {
  apiBaseUrl: 'https://api.defax.axelson.gg',
  rtc: {
    stunUrls: ['stun:stun.cloudflare.com:3478'],
    probeStunUrls: ['stun:stun.l.google.com:19302'],
  },
  transfer: { chunkSize: 256 * 1024, bufferLow: 1024 * 1024, relayThrottleBytesPerSecond: 625_000 },
  timeouts: {
    connect: 30_000,
    request: 10_000,
    heartbeat: 2000,
    idle: 10_000,
    relayHeartbeat: 5000,
    relayIdle: 15_000,
  },
  ui: { copiedReset: 2000, sampleInterval: 1000 },
};
