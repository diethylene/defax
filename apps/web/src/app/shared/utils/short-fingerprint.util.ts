/** Leading characters kept in the short fingerprint. */
const HEAD_LENGTH = 8;

/** Trailing characters kept in the short fingerprint. */
const TAIL_LENGTH = 4;

/**
 * Shortens a file digest for compact display.
 * @param digest Full file digest.
 * @returns First 8 characters, three dots, and last 4 characters, or the digest when it is already short.
 */
export const shortFingerprint = (digest: string): string =>
  digest.length <= HEAD_LENGTH + TAIL_LENGTH
    ? digest
    : `${digest.slice(0, HEAD_LENGTH)}...${digest.slice(-TAIL_LENGTH)}`;
