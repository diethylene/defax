import { utf8ToBytes } from '@noble/hashes/utils.js';

/** CPace DSI for the ristretto255 suite. */
export const CPACE_DSI = utf8ToBytes('CPaceRistretto255');

/** CPace block size in bytes. */
export const SHA512_BLOCK_SIZE = 128;
