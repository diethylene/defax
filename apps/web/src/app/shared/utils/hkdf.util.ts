/**
 * Derives an AES-GCM key and a bit string from input key material.
 * @param ikm Input key material, zeroed once imported.
 * @param salt HKDF salt.
 * @param info Info labels for the derived key and the derived bits.
 * @param bitLength Length of the derived bits in bits.
 * @returns The non-extractable key and the derived bits.
 */
export const deriveKeyAndBits = async (
  ikm: Uint8Array<ArrayBuffer>,
  salt: Uint8Array<ArrayBuffer>,
  info: { readonly key: Uint8Array<ArrayBuffer>; readonly bits: Uint8Array<ArrayBuffer> },
  bitLength: number,
): Promise<{ readonly key: CryptoKey; readonly bits: Uint8Array }> => {
  const base = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, [
    'deriveKey',
    'deriveBits',
  ]);
  ikm.fill(0);

  const key = await crypto.subtle.deriveKey(
    { name: 'HKDF', hash: 'SHA-512', salt, info: info.key },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );

  const bits = new Uint8Array(
    await crypto.subtle.deriveBits(
      { name: 'HKDF', hash: 'SHA-512', salt, info: info.bits },
      base,
      bitLength,
    ),
  );

  return { key, bits };
};
