import { PGP_WORDS } from './pgp-wordlist';

/** PGP word list entries, lowercased for comparison. */
export const PGP_WORD_SET: ReadonlySet<string> = new Set(
  PGP_WORDS.map((word) => word.toLowerCase()),
);
