import { PGP_WORDS } from './pgp-wordlist';

/** Lowercased PGP word list entries in order. */
export const PGP_WORDS_LOWER: readonly string[] = PGP_WORDS.map((word) => word.toLowerCase());
