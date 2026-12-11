import type { RoomCreated } from '@contract/signal/room-created.model';
import type { RoomId } from '@contract/signal/room-id.model';
import type { Sid } from '@contract/signal/sid.model';
import type { Observable } from 'rxjs';
import type { SignalLoss } from '../../shared/types/signal-loss.type';
import type { SignalMessage } from '../../shared/utils/signal-message.util';

/** Transport exchanging signaling messages with the other peer. */
export abstract class SignalTransport {
  /** Every inbound signaling message. */
  abstract readonly messages$: Observable<SignalMessage>;
  /** Emits once per room when the peer, the room, or the relay is lost. */
  abstract readonly lost$: Observable<SignalLoss>;

  /**
   * Creates a room and becomes its host.
   * @returns Observable of the generated room id and host session id.
   */
  abstract createRoom(): Observable<RoomCreated>;

  /**
   * Joins an existing room as a guest.
   * @param roomId Room to join.
   * @returns Observable of the host session id.
   */
  abstract joinRoom(roomId: RoomId): Observable<Sid>;

  /**
   * Sends a signaling message to the other peer.
   * @param message Message to send.
   */
  abstract send(message: SignalMessage): void;

  /** Closes the transport and releases its resources. */
  abstract close(): void;
}
