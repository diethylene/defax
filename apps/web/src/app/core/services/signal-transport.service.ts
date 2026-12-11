import type { RoomCreated } from '@contract/signal/room-created.model';
import type { RoomId } from '@contract/signal/room-id.model';
import type { Sid } from '@contract/signal/sid.model';
import { type Observable, Subject, takeUntil } from 'rxjs';
import type { SignalMessage } from '../../shared/utils/signal-message.util';
import type { SignalLoss } from '../types/signal-loss.type';
import type { IdlePhase, Phase } from '../types/transport-phase.type';

/** Phase with no room open. */
const IDLE: IdlePhase = { _tag: 'idle' };

/** Whether each phase has an open room whose loss is reportable. */
const ROOM_OPEN = {
  idle: false,
  'host-waiting': true,
  'host-joined': true,
  'guest-connecting': false,
  'guest-joined': true,
  'guest-rejected': false,
} satisfies Record<Phase['_tag'], boolean>;

/**
 * Tells whether the phase has an open room.
 * @param phase Phase to inspect.
 * @returns Whether a room is open in that phase.
 */
const roomOpen = (phase: Phase): boolean => ROOM_OPEN[phase._tag];

/** Transport exchanging signaling messages with the other peer. */
export abstract class SignalTransport {
  /** Emits when the current room is left, ending every stream scoped to it. */
  private readonly leftRoom$ = new Subject<void>();
  /** Losses of the peer, the room, or the relay. */
  private readonly losses = new Subject<SignalLoss>();
  /** Phase the transport is in; only this class writes it. */
  private currentPhase: Phase = IDLE;

  /** Every inbound signaling message. */
  abstract readonly messages$: Observable<SignalMessage>;
  /** Emits once per room when the peer, the room, or the relay is lost. */
  readonly lost$ = this.losses.asObservable();

  /** Current lifecycle phase. */
  protected get phase(): Phase {
    return this.currentPhase;
  }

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

  /**
   * Moves to a phase, ending the room and its watchers when the room closes.
   * @param next Phase to move to.
   */
  protected moveTo(next: Phase): void {
    const roomWasOpen = roomOpen(this.currentPhase);
    const roomIsOpen = roomOpen(next);
    this.currentPhase = next;
    if (roomWasOpen === roomIsOpen) return;
    this.leftRoom$.next();
    if (roomIsOpen) this.startRoomWatchers();
  }

  /** Starts the watchers that watch the room while it is open. */
  protected abstract startRoomWatchers(): void;

  /** Ends the room and returns to idle. */
  protected leaveRoom(): void {
    this.moveTo(IDLE);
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
    if (!roomOpen(this.currentPhase)) return;
    this.leaveRoom();
    this.losses.next(loss);
  }
}
