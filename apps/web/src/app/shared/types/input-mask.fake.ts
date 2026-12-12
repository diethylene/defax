import type { InputMask } from './input-mask.type';

/**
 * Masks text to its digits, with a dash after the third one once a fourth arrives.
 * @param raw Text to mask.
 * @returns The digits in `raw`, with a dash after the third one when a fourth follows.
 */
export const fakeInputMask: InputMask = (raw) => {
  const digits = raw.replaceAll(/[^0-9]/g, '');
  return digits.length > 3 ? `${digits.slice(0, 3)}-${digits.slice(3)}` : digits;
};
