import { UNSET_VALUE } from '@web/core/constants/unset-value.constant';
import * as Option from 'effect/Option';

/**
 * Builds a modifier that maps an optional value to text, or the unset value when absent.
 * @param onSome Maps a present value to text.
 * @returns Modifier from an optional value to text.
 */
export const valueOrUnset =
  <T>(onSome: (value: T) => string) =>
  (value: T | undefined): string =>
    Option.match(Option.fromUndefinedOr(value), {
      onNone: (): string => UNSET_VALUE,
      onSome,
    });
