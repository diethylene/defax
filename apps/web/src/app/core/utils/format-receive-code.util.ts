import type { ReceiveCode } from './passcode.util';
import { normalizePassword } from './password.util';

/**
 * Writes a receive code as the text a user can type back.
 * @param code Receive code to write.
 * @returns The canonical code text.
 */
export const formatReceiveCode = ({ roomId, password }: ReceiveCode): string =>
  normalizePassword(`${roomId}-${password}`);
