import type { Identity } from '@contract/signal/identity.model';

/**
 * Formats the peer description shown across the app.
 * @param identity Peer fields carrying the browser and operating system names.
 * @returns Browser and operating system text.
 */
export const peerLabel = (identity: Pick<Identity, 'browser' | 'os'>): string =>
  `${identity.browser} on ${identity.os}`;
