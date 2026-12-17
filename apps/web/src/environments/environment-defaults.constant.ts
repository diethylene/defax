import type { Environment } from './environment.interface';

/** Settings both builds share; only the API origin differs between them. */
export const ENVIRONMENT_DEFAULTS: Omit<Environment, 'apiBaseUrl'> = {
  rtc: {
    stunUrls: ['stun:stun.cloudflare.com:3478'],
    probeStunUrls: ['stun:stun.l.google.com:19302'],
  },
  transfer: { chunkSize: 256 * 1024, bufferLow: 1024 * 1024, relayThrottleBytesPerSecond: 625_000 },
  timeouts: { connect: 30_000, request: 10_000 },
  ui: { copiedReset: 2000, sampleInterval: 1000, signalingLatencyInterval: 180_000 },
};
