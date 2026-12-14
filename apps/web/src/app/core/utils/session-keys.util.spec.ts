import { deriveSessionKeys } from './session-keys.util';

const encoder = new TextEncoder();

describe('deriveSessionKeys', () => {
  it('derives a non-extractable AES-GCM key and a SAS string', async () => {
    const { signalingKey, sas } = await deriveSessionKeys(
      new Uint8Array(64).fill(1),
      new Uint8Array(16).fill(2),
    );
    expect(signalingKey.extractable).toBe(false);
    expect(signalingKey.algorithm.name).toBe('AES-GCM');
    expect(sas).toMatch(/^\d+$/);
  });

  it('zeroes the isk after importing', async () => {
    const isk = new Uint8Array(64).fill(1);
    await deriveSessionKeys(isk, new Uint8Array(16).fill(2));
    expect(Array.from(isk).every((byte) => byte === 0)).toBe(true);
  });

  it('derives the same SAS for the same inputs', async () => {
    const sid = new Uint8Array(16).fill(3);
    const first = await deriveSessionKeys(new Uint8Array(64).fill(4), sid);
    const second = await deriveSessionKeys(new Uint8Array(64).fill(4), sid);
    expect(first.sas).toBe(second.sas);
  });

  it('signaling key encrypts and decrypts', async () => {
    const { signalingKey } = await deriveSessionKeys(
      new Uint8Array(64).fill(5),
      new Uint8Array(16).fill(6),
    );
    const data = encoder.encode('defax');
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, signalingKey, data);
    const decrypted = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, signalingKey, encrypted);
    expect(new TextDecoder().decode(decrypted)).toBe('defax');
  });

  describe('invariants', () => {
    it('pins the DeFax HKDF labels and SAS format', async () => {
      const { signalingKey, sas } = await deriveSessionKeys(
        new Uint8Array(64).fill(1),
        new Uint8Array(16).fill(2),
      );
      const encrypted = await crypto.subtle.encrypt(
        { name: 'AES-GCM', iv: new Uint8Array(12).fill(7), additionalData: new Uint8Array(0) },
        signalingKey,
        encoder.encode('defax'),
      );

      expect(sas).toBe('765462');
      expect(Array.from(new Uint8Array(encrypted))).toEqual([
        223, 95, 2, 31, 79, 253, 236, 22, 72, 197, 201, 121, 19, 2, 232, 249, 125, 162, 164, 250,
        252,
      ]);
    });
  });
});
