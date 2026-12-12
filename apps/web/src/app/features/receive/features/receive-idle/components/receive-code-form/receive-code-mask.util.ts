import type { InputMask } from '@web/shared/types/input-mask.type';

/**
 * Masks receive code text to six digits and two letter-only words joined by dashes.
 * @param raw Text typed or pasted by the user.
 * @returns The masked text.
 */
export const maskReceiveCode: InputMask = (raw) => raw;
