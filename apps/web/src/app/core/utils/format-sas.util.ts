import { bytesToNumberBE } from '@noble/curves/utils.js';

/**
 * Formats SAS bits as the six-digit code both peers compare.
 * @param bits Derived SAS bits.
 * @returns The six-digit code as text.
 */
export const formatSas = (bits: Uint8Array): string =>
  (bytesToNumberBE(bits) % 1_000_000n).toString().padStart(6, '0');
