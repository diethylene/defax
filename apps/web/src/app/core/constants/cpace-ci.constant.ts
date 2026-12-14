import { PROTOCOL_VERSION } from '@contract/signal/protocol-version.constant';
import { utf8ToBytes } from '@noble/hashes/utils.js';

/** Client identifier CPace binds into the generator string. */
export const CPACE_CI = utf8ToBytes(`defax-${PROTOCOL_VERSION}`);
