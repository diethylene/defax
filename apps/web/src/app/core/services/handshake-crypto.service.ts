import { Injectable } from '@angular/core';
import { decodeBase64Url } from '@contract/signal/base64url.util';
import { type Sid, sidToBytes } from '@contract/signal/sid.model';
import { utf8ToBytes } from '@noble/hashes/utils.js';
import {
  deriveGeneratorString,
  derivePublicKey,
  deriveSharedSecret,
  isValidPublicKey,
  mapToGroup,
  secretFromBytes,
} from '../../shared/utils/cpace.util';
import { deriveIsk as deriveIskBytes } from '../../shared/utils/isk.util';
import { CPACE_CI } from '../constants/cpace-ci.constant';
import type { HandshakeKeyPair } from '../interfaces/handshake-key-pair.interface';
import { normalizePassword } from '../utils/password.util';

/** CPace key agreement math, loaded on demand. */
@Injectable({ providedIn: 'root' })
export class HandshakeCryptoService {
  /**
   * Derives the CPace secret and public key for a session.
   * @param sid Session id both peers share.
   * @param password Password both peers share.
   * @returns The secret scalar and the public key.
   */
  deriveKeyPair(sid: Sid, password: string): HandshakeKeyPair {
    const generator = mapToGroup(
      deriveGeneratorString(sidToBytes(sid), utf8ToBytes(normalizePassword(password)), {
        ci: CPACE_CI,
      }),
    );
    const secret = this.generateSecret();
    return { secret, publicKey: derivePublicKey(secret, generator) };
  }

  /**
   * Decodes a peer public key and rejects one outside the group.
   * @param value Base64url encoded public key.
   * @returns The decoded public key.
   */
  decodePeerKey(value: string): Uint8Array {
    const key = decodeBase64Url(value);
    if (!isValidPublicKey(key)) {
      throw new Error('invalid peer public key');
    }
    return key;
  }

  /**
   * Derives the implicit session key from the shared secret.
   * @param keyPair Own CPace secret and public key.
   * @param peerPublicKey Peer public key.
   * @param sid Session id both peers share.
   * @param ownIsInitiator Whether this side initiated the handshake.
   * @returns The 64-byte implicit session key.
   */
  deriveIsk(
    keyPair: HandshakeKeyPair,
    peerPublicKey: Uint8Array,
    sid: Sid,
    ownIsInitiator: boolean,
  ): Uint8Array {
    const sharedSecret = deriveSharedSecret(keyPair.secret, peerPublicKey, keyPair.publicKey);
    const yInitiator = ownIsInitiator ? keyPair.publicKey : peerPublicKey;
    const yResponder = ownIsInitiator ? peerPublicKey : keyPair.publicKey;
    const isk = deriveIskBytes(sidToBytes(sid), sharedSecret, yInitiator, yResponder);
    sharedSecret.fill(0);
    return isk;
  }

  /**
   * Draws a random CPace secret and zeroes its buffer.
   * @returns The secret scalar.
   */
  private generateSecret(): bigint {
    const bytes = crypto.getRandomValues(new Uint8Array(32));
    try {
      return secretFromBytes(bytes);
    } finally {
      bytes.fill(0);
    }
  }
}
