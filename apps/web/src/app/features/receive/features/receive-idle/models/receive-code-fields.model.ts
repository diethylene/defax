import type { CodeFieldValidity } from '@web/store/receive/code-entry.type';
import * as Schema from 'effect/Schema';
import { pinValidity, wordValidity } from '../utils/code-field-validity.util';

/** Values of the three receive code fields. */
export interface ReceiveCodeFields {
  /** Six-digit room PIN. */
  readonly pin: string;
  /** First PGP word. */
  readonly word1: string;
  /** Second PGP word. */
  readonly word2: string;
}

/** Validation outcome for each PIN validity. */
const PIN_OUTCOMES = {
  empty: '',
  incomplete: 'Enter all six digits.',
  invalid: 'Use digits only.',
  valid: true,
} satisfies Record<CodeFieldValidity, string | boolean>;

/** Validation outcome for each word validity. */
const WORD_OUTCOMES = {
  empty: 'Enter a code word.',
  incomplete: 'Finish the word, or pick a suggestion.',
  invalid: 'Not a code word. Check the spelling.',
  valid: true,
} satisfies Record<CodeFieldValidity, string | boolean>;

/** Schema validating the three receive code fields with per-field messages. */
export const ReceiveCodeFieldsSchema: Schema.Codec<ReceiveCodeFields> = Schema.Struct({
  /** Six-digit room PIN. */
  pin: Schema.String.pipe(
    Schema.check(
      Schema.makeFilter((pin: string): string | boolean => PIN_OUTCOMES[pinValidity(pin)]),
    ),
  ),
  /** First PGP word. */
  word1: Schema.String.pipe(
    Schema.check(
      Schema.makeFilter((word: string): string | boolean => WORD_OUTCOMES[wordValidity(word)]),
    ),
  ),
  /** Second PGP word. */
  word2: Schema.String.pipe(
    Schema.check(
      Schema.makeFilter((word: string): string | boolean => WORD_OUTCOMES[wordValidity(word)]),
    ),
  ),
});
