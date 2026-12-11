import type { RoomCreated } from '@contract/signal/room-created.model';
import type { RoomId } from '@contract/signal/room-id.model';
import type { Sid } from '@contract/signal/sid.model';
import { type Observable, Subject, takeUntil } from 'rxjs';
import type { SignalMessage } from '../../shared/utils/signal-message.util';
import type { SignalLoss } from '../types/signal-loss.type';

/** Transport exchanging signaling messages with the other peer. */
export abstract class SignalTransport {
  /** Emits when the current room is left, ending every stream scoped to it. */
  private readonly leftRoom$ = new Subject<void>();
  /** Losses of the peer, the room, or the relay. */
  private readonly losses = new Subject<SignalLoss>();
  /** Whether a room is entered; only enterRoom and leaveRoom write it. */
  private inRoom = false;

  /** Every inbound signaling message. */
  abstract readonly messages$: Observable<SignalMessage>;
  /** Emits once per room when the peer, the room, or the relay is lost. */
  readonly lost$ = this.losses.asObservable();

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

  /** Enters a room, where a loss of the peer, the room, or the relay becomes reportable. */
  protected enterRoom(): void {
    this.leaveRoom();
    this.inRoom = true;
  }

  /** Leaves the room and ends every stream scoped to it. */
  protected leaveRoom(): void {
    this.inRoom = false;
    this.leftRoom$.next();
  }

  /**
   * Keeps a stream watching the room only until it is left.
   * @param source Stream watching the room.
   * @returns The same stream, ended when the room is left.
   */
  protected roomScoped<T>(source: Observable<T>): Observable<T> {
    return source.pipe(takeUntil(this.leftRoom$));
  }

  /**
   * Reports the first loss of this room, dropping later ones and reports outside a room.
   * @param loss Loss to report.
   */
  protected report(loss: SignalLoss): void {
    if (!this.inRoom) return;
    this.leaveRoom();
    this.losses.next(loss);
  }
}
