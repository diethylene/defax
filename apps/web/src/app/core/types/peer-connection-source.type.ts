/** Peer connection members the channel handle reads and writes. */
export type PeerConnectionSource = EventTarget &
  Pick<RTCPeerConnection, 'close' | 'connectionState' | 'getStats'>;
