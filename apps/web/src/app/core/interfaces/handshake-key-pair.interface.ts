/** Secret scalar and public key of one CPace handshake participant. */
export interface HandshakeKeyPair {
  /** Random secret scalar for the CPace exchange. */
  readonly secret: bigint;
  /** Public key shared with the peer. */
  readonly publicKey: Uint8Array;
}
