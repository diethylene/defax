import { concatBytes } from '@noble/curves/utils.js';

/** AES-GCM nonce length in bytes. */
const NONCE_LENGTH = 12;

/** Smallest valid sealed message: nonce plus GCM tag. */
const MIN_SEALED_LENGTH = NONCE_LENGTH + 16;

/**
 * Encrypts a plaintext under its additional data binding.
 * @param key AES-GCM key shared by both peers.
 * @param plaintext Bytes to encrypt.
 * @param aad Additional data binding the message to its context.
 * @returns The nonce followed by the ciphertext and GCM tag.
 */
export const seal = async (
  key: CryptoKey,
  plaintext: Uint8Array<ArrayBuffer>,
  aad: Uint8Array<ArrayBuffer>,
): Promise<Uint8Array<ArrayBuffer>> => {
  const nonce = crypto.getRandomValues(new Uint8Array(NONCE_LENGTH));
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: nonce, additionalData: aad },
    key,
    plaintext,
  );
  return concatBytes(nonce, new Uint8Array(ciphertext));
};

/**
 * Decrypts a sealed message under its additional data binding.
 * @param key AES-GCM key shared by both peers.
 * @param sealed Nonce followed by the ciphertext and GCM tag.
 * @param aad Additional data the message was sealed under.
 * @returns The decrypted plaintext.
 */
export const open = async (
  key: CryptoKey,
  sealed: Uint8Array<ArrayBuffer>,
  aad: Uint8Array<ArrayBuffer>,
): Promise<Uint8Array<ArrayBuffer>> => {
  if (sealed.length < MIN_SEALED_LENGTH) {
    throw new Error('sealed message is too short');
  }
  const nonce = sealed.subarray(0, NONCE_LENGTH);
  const ciphertext = sealed.subarray(NONCE_LENGTH);
  const plaintext = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: nonce, additionalData: aad },
    key,
    ciphertext,
  );
  return new Uint8Array(plaintext);
};
