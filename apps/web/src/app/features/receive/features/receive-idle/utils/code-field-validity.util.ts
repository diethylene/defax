import { decodeRoomId } from '@contract/signal/room-id.model';
import { PGP_WORD_SET } from '@web/shared/constants/pgp-word-set.constant';
import { PGP_WORDS } from '@web/shared/constants/pgp-wordlist';
import type { CodeFieldValidity } from '@web/store/receive/code-entry.type';
import * as Match from 'effect/Match';
import * as Option from 'effect/Option';

/** PGP word list entries lowercased for prefix matching. */
const PGP_WORDS_LOWER: readonly string[] = PGP_WORDS.map((word) => word.toLowerCase());

/**
 * Classifies a PIN field value.
 * @param pin PIN text typed by the user.
 * @returns Validity of the PIN field.
 */
export const pinValidity = (pin: string): CodeFieldValidity =>
  Match.value(pin).pipe(
    Match.when('', (): CodeFieldValidity => 'empty'),
    Match.when(
      (value) => !/^\d+$/.test(value),
      (): CodeFieldValidity => 'invalid',
    ),
    Match.when(
      (value) => value.length < 6,
      (): CodeFieldValidity => 'incomplete',
    ),
    Match.when(
      (value) => Option.isSome(decodeRoomId(value)),
      (): CodeFieldValidity => 'valid',
    ),
    Match.orElse((): CodeFieldValidity => 'invalid'),
  );

/**
 * Classifies a word field value.
 * @param word Word text typed by the user.
 * @returns Validity of the word field.
 */
export const wordValidity = (word: string): CodeFieldValidity => {
  const normalized = word.trim().toLowerCase();
  return Match.value(normalized).pipe(
    Match.when('', (): CodeFieldValidity => 'empty'),
    Match.when(
      (value) => PGP_WORD_SET.has(value),
      (): CodeFieldValidity => 'valid',
    ),
    Match.when(
      (value) => PGP_WORDS_LOWER.some((candidate) => candidate.startsWith(value)),
      (): CodeFieldValidity => 'incomplete',
    ),
    Match.orElse((): CodeFieldValidity => 'invalid'),
  );
};
