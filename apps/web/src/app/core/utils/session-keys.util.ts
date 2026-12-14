import { PROTOCOL_VERSION } from '@contract/signal/protocol-version.constant';
import { utf8ToBytes } from '@noble/hashes/utils.js';
import { deriveKeyAndBits } from '../../shared/utils/hkdf.util';
import { formatSas } from './format-sas.util';

/**
 * Builds the protocol-versioned HKDF info label for a purpose.
 * @param value Purpose of the derived key.
 * @returns The label bytes.
 */
const label = (value: string): Uint8Array<ArrayBuffer> =>
  utf8ToBytes(`defax-${PROTOCOL_VERSION} ${value}`);

/**
 * Derives the signaling key and the SAS from the implicit session key.
 * @param isk Implicit session key, zeroed once imported.
 * @param sid Session id used as the HKDF salt.
 * @returns The AES-GCM signaling key and the six-digit SAS.
 */
export const deriveSessionKeys = async (
  isk: Uint8Array<ArrayBuffer>,
  sid: Uint8Array<ArrayBuffer>,
): Promise<{ signalingKey: CryptoKey; sas: string }> => {
  const { key: signalingKey, bits: sasBits } = await deriveKeyAndBits(
    isk,
    sid,
    { key: label('signaling-key'), bits: label('sas') },
    32,
  );
  const sas = formatSas(sasBits);
  sasBits.fill(0);

  return { signalingKey, sas };
};
