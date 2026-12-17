import { PGP_WORDS_LOWER } from './pgp-words-lower.constant';

/** PGP word list entries, lowercased for comparison. */
export const PGP_WORD_SET: ReadonlySet<string> = new Set(PGP_WORDS_LOWER);
