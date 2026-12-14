import { decodeRoomId, type RoomId } from '@contract/signal/room-id.model';
import * as Option from 'effect/Option';
import { PGP_WORD_SET } from '../../shared/constants/pgp-word-set.constant';
import { normalizePassword } from './password.util';

/** A room id and password decoded from a receive code. */
export interface ReceiveCode {
  /** Six-digit room id. */
  roomId: RoomId;
  /** Two-word password. */
  password: string;
}

/**
 * Checks that a hyphen separates a room id from a password.
 * @param separator Index of the first hyphen.
 * @param length Length of the full code.
 * @returns True when both sides of the hyphen are non-empty.
 */
const isSeparatorInside = (separator: number, length: number): boolean =>
  separator > 0 && separator < length - 1;

/**
 * Splits a normalized code on its first hyphen.
 * @param code Normalized passcode text.
 * @returns The room id and password, or null when a side is missing.
 */
const splitCode = (code: string): readonly [string, string] | null => {
  const separator = code.indexOf('-');
  return isSeparatorInside(separator, code.length)
    ? [code.slice(0, separator), code.slice(separator + 1)]
    : null;
};

/**
 * Checks that a password is two known PGP words.
 * @param password Candidate password.
 * @returns True when both words are in the word list.
 */
const isPgpPair = (password: string): boolean => {
  const words = password.split('-');
  return words.length === 2 && words.every((word) => PGP_WORD_SET.has(word));
};

/**
 * Reads a receive code from user input.
 * @param input Text typed or pasted by the user.
 * @returns The decoded receive code, or none when the text is not one.
 */
export const parseReceiveCode = (input: string): Option.Option<ReceiveCode> => {
  const parts = splitCode(normalizePassword(input));
  if (!parts) return Option.none();
  const [roomId, password] = parts;
  return Option.map(
    Option.filter(decodeRoomId(roomId), () => isPgpPair(password)),
    (decoded) => ({ roomId: decoded, password }),
  );
};
