import { PGP_WORD_SET } from '@web/shared/constants/pgp-word-set.constant';
import type { InputMask } from '@web/shared/types/input-mask.type';
import * as EffectArray from 'effect/Array';
import { pipe } from 'effect/Function';
import * as Match from 'effect/Match';

/** Digits a receive code keeps before its words. */
const DIGIT_COUNT = 6;

/** Separator the masked text always uses. */
const DASH = '-';

/** One character classified by what the mask does with it. */
type MaskChar =
  | { readonly _tag: 'Digit'; readonly value: string }
  | { readonly _tag: 'Letter'; readonly value: string }
  | { readonly _tag: 'Separator' }
  | { readonly _tag: 'Other' };

/** Mask phase and the text it has collected so far. */
type MaskState =
  | { readonly _tag: 'Digits'; readonly digits: string }
  | { readonly _tag: 'WordOne'; readonly digits: string; readonly wordOne: string }
  | {
      readonly _tag: 'WordTwo';
      readonly digits: string;
      readonly wordOne: string;
      readonly wordTwo: string;
    };

/** Mask state narrowed to one phase. */
type StateOf<Tag extends MaskState['_tag']> = Extract<MaskState, { readonly _tag: Tag }>;

/** Handlers of one phase, keyed by the class of the character they receive. */
type PhaseTransitions<Tag extends MaskState['_tag']> = Readonly<
  Record<MaskChar['_tag'], (state: StateOf<Tag>, char: MaskChar) => MaskState>
>;

/** Pattern matching one decimal digit. */
const IS_DIGIT = /^\d$/;

/** Pattern matching one ASCII letter. */
const IS_LETTER = /^[A-Za-z]$/;

/** Pattern matching one separator, whitespace included. */
const IS_SEPARATOR = /^[\s_-]$/;

/** State before any character is read. */
const emptyMask: MaskState = { _tag: 'Digits', digits: '' };

/**
 * Classifies one character for the transition table.
 * @param value The character to classify.
 * @returns The character's class.
 */
const classify = (value: string): MaskChar =>
  Match.value(value).pipe(
    Match.when(
      (char) => IS_DIGIT.test(char),
      (char) => ({ _tag: 'Digit', value: char }) satisfies MaskChar,
    ),
    Match.when(
      (char) => IS_LETTER.test(char),
      (char) => ({ _tag: 'Letter', value: char }) satisfies MaskChar,
    ),
    Match.when(
      (char) => IS_SEPARATOR.test(char),
      () => ({ _tag: 'Separator' }) satisfies MaskChar,
    ),
    Match.orElse(() => ({ _tag: 'Other' }) satisfies MaskChar),
  );

/**
 * Reads the text a character contributes to the output.
 * @param char A classified character.
 * @returns The character's text, empty for separators and dropped characters.
 */
const textOf = (char: MaskChar): string =>
  Match.value(char).pipe(
    Match.when({ _tag: 'Digit' }, ({ value }) => value),
    Match.when({ _tag: 'Letter' }, ({ value }) => value),
    Match.orElse(() => ''),
  );

/**
 * Builds the digit phase state, keeping at most six digits.
 * @param digits Digits collected so far.
 * @returns The digit phase state.
 */
const keepDigits = (digits: string): MaskState => ({
  _tag: 'Digits',
  digits: digits.slice(0, DIGIT_COUNT),
});

/**
 * Builds the first word state, whose dash is already due.
 * @param digits The digit group.
 * @param wordOne Letters of the first word.
 * @returns The first word state.
 */
const keepWordOne = (digits: string, wordOne: string): MaskState => ({
  _tag: 'WordOne',
  digits,
  wordOne,
});

/**
 * Builds the second word state.
 * @param digits The digit group.
 * @param wordOne Letters of the first word.
 * @param wordTwo Letters of the second word.
 * @returns The second word state.
 */
const keepWordTwo = (digits: string, wordOne: string, wordTwo: string): MaskState => ({
  _tag: 'WordTwo',
  digits,
  wordOne,
  wordTwo,
});

/**
 * Adds a digit to the group while it has room.
 * @param state The digit phase state.
 * @param char The digit character.
 * @returns The next state.
 */
const addDigit = (state: StateOf<'Digits'>, char: MaskChar): MaskState =>
  keepDigits(state.digits + textOf(char));

/**
 * Ends the digit group at a separator, or drops the separator before any digit.
 * @param state The digit phase state.
 * @returns The next state.
 */
const separateDigits = (state: StateOf<'Digits'>): MaskState =>
  Match.value(state.digits).pipe(
    Match.when('', () => state),
    Match.orElse((digits) => keepWordOne(digits, '')),
  );

/**
 * Starts the first word with a letter once six digits are in, and drops the letter before.
 * @param state The digit phase state.
 * @param char The letter character.
 * @returns The next state.
 */
const startWordOne = (state: StateOf<'Digits'>, char: MaskChar): MaskState =>
  Match.value(state.digits).pipe(
    Match.when(
      (digits) => digits.length === DIGIT_COUNT,
      (digits) => keepWordOne(digits, textOf(char)),
    ),
    Match.orElse(() => state),
  );

/**
 * Ends the first word at a separator, or drops the separator after an empty word.
 * @param state The first word state.
 * @returns The next state.
 */
const separateWordOne = (state: StateOf<'WordOne'>): MaskState =>
  Match.value(state.wordOne).pipe(
    Match.when('', () => state),
    Match.orElse((wordOne) => keepWordTwo(state.digits, wordOne, '')),
  );

/**
 * Adds a letter to the first word, or opens the second word when the first is a known PGP word.
 * @param state The first word state.
 * @param char The letter character.
 * @returns The next state.
 */
const addWordOne = (state: StateOf<'WordOne'>, char: MaskChar): MaskState =>
  Match.value(state.wordOne).pipe(
    Match.when(
      (wordOne) => PGP_WORD_SET.has(wordOne.toLowerCase()),
      (wordOne) => keepWordTwo(state.digits, wordOne, textOf(char)),
    ),
    Match.orElse((wordOne) => keepWordOne(state.digits, wordOne + textOf(char))),
  );

/**
 * Adds a letter to the second word.
 * @param state The second word state.
 * @param char The letter character.
 * @returns The next state.
 */
const addWordTwo = (state: StateOf<'WordTwo'>, char: MaskChar): MaskState =>
  keepWordTwo(state.digits, state.wordOne, state.wordTwo + textOf(char));

/** Transitions out of the digit phase. */
const digitsTransitions: PhaseTransitions<'Digits'> = {
  Digit: addDigit,
  Letter: startWordOne,
  Separator: separateDigits,
  Other: (state) => state,
};

/** Transitions out of the first word phase. */
const wordOneTransitions: PhaseTransitions<'WordOne'> = {
  Digit: (state) => state,
  Letter: addWordOne,
  Separator: separateWordOne,
  Other: (state) => state,
};

/** Transitions out of the second word phase. */
const wordTwoTransitions: PhaseTransitions<'WordTwo'> = {
  Digit: (state) => state,
  Letter: addWordTwo,
  Separator: (state) => state,
  Other: (state) => state,
};

/**
 * Applies one classified character to the mask state.
 * @param state The current state.
 * @param char The classified character.
 * @returns The next state.
 */
const step = (state: MaskState, char: MaskChar): MaskState =>
  Match.value(state).pipe(
    Match.when({ _tag: 'Digits' }, (digits) => digitsTransitions[char._tag](digits, char)),
    Match.when({ _tag: 'WordOne' }, (wordOne) => wordOneTransitions[char._tag](wordOne, char)),
    Match.when({ _tag: 'WordTwo' }, (wordTwo) => wordTwoTransitions[char._tag](wordTwo, char)),
    Match.exhaustive,
  );

/**
 * Renders a mask state as text, with every dash due so far.
 * @param state The mask state.
 * @returns The masked text.
 */
const render = (state: MaskState): string =>
  Match.value(state).pipe(
    Match.when({ _tag: 'Digits' }, ({ digits }) => digits),
    Match.when({ _tag: 'WordOne' }, ({ digits, wordOne }) => `${digits}${DASH}${wordOne}`),
    Match.when(
      { _tag: 'WordTwo' },
      ({ digits, wordOne, wordTwo }) => `${digits}${DASH}${wordOne}${DASH}${wordTwo}`,
    ),
    Match.exhaustive,
  );

/**
 * Masks receive code text to six digits and two letter-only words joined by dashes.
 * @param raw Text typed or pasted by the user.
 * @returns The masked text.
 */
export const maskReceiveCode: InputMask = (raw) =>
  pipe(
    EffectArray.fromIterable(raw),
    EffectArray.reduce<MaskState, string>(emptyMask, (state, value) =>
      step(state, classify(value)),
    ),
    render,
  );
