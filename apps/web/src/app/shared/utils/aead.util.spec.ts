import { describe, expect, it } from 'vitest';
import { open, seal } from './aead.util';

const encoder = new TextEncoder();
const decoder = new TextDecoder();

/** Additional data the tests bind a message to. */
const aad = encoder.encode('482913-initiator-file');

/** Generates a fresh 256-bit AES-GCM key. */
const testKey = async (): Promise<CryptoKey> =>
  crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);

describe('aead', () => {
  describe('success', () => {
    it('seals and opens a message', async () => {
      const key = await testKey();
      const sealed = await seal(key, encoder.encode('hello'), aad);
      const opened = await open(key, sealed, aad);
      expect(decoder.decode(opened)).toBe('hello');
    });

    it('prepends a 12-byte nonce', async () => {
      const key = await testKey();
      const sealed = await seal(key, encoder.encode('hello'), aad);
      // 12-byte nonce + 5-byte plaintext + 16-byte GCM tag.
      expect(sealed.length).toBe(12 + 5 + 16);
    });
  });

  describe('invariants', () => {
    it('rejects a message opened under different additional data', async () => {
      const key = await testKey();
      const sealed = await seal(key, encoder.encode('hello'), aad);
      await expect(open(key, sealed, encoder.encode('999999-responder-file'))).rejects.toThrow();
    });

    it('rejects tampered ciphertext', async () => {
      const key = await testKey();
      const sealed = await seal(key, encoder.encode('hello'), aad);
      const tampered = sealed.map((byte, index) =>
        index === sealed.length - 1 ? byte ^ 0xff : byte,
      );
      await expect(open(key, tampered, aad)).rejects.toThrow();
    });

    it('rejects a sealed message that is too short', async () => {
      const key = await testKey();
      await expect(open(key, new Uint8Array(27), aad)).rejects.toThrow('too short');
    });
  });
});
