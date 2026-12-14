import type { Role } from '@contract/signal/role.type';
import type { SealedKind } from '@contract/signal/sealed-kind.model';
import { utf8ToBytes } from '@noble/hashes/utils.js';
import { lvCat } from '../../shared/utils/lv-cat.util';

/**
 * Builds the additional data binding a message to its room, sender and kind.
 * @param roomId Room the message belongs to.
 * @param sealedBy Role that sealed the message.
 * @param kind Kind the message was sealed as.
 * @returns The length-prefixed additional data.
 */
export const signalAad = (
  roomId: string,
  sealedBy: Role,
  kind: SealedKind,
): Uint8Array<ArrayBuffer> => lvCat(utf8ToBytes(roomId), utf8ToBytes(sealedBy), utf8ToBytes(kind));
