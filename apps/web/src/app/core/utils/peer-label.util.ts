import type { Identity } from '@contract/signal/identity.model';

/**
 * Formats the peer description shown across the app.
 * @param identity Peer identity.
 * @returns Browser and operating system text.
 */
export const peerLabel = (identity: Identity): string => `${identity.browser} on ${identity.os}`;
