import type { ReceiveCode } from '@web/core/utils/passcode.util';
import type { ReceiveCodeFields } from '../models/receive-code-fields.model';

/**
 * Splits a parsed code into the three form fields.
 * @param code Parsed receive code.
 * @returns Field values for the code.
 */
export const fieldsFromCode = (code: ReceiveCode): ReceiveCodeFields => {
  const [word1 = '', word2 = ''] = code.password.split('-');
  return { pin: code.roomId, word1, word2 };
};
