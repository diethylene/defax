import { Injectable } from '@angular/core';
import { type Observable, Subject } from 'rxjs';

/** Carries handshake milestones without pulling crypto code into the main bundle. */
@Injectable({ providedIn: 'root' })
export class HandshakeEventsService {
  /** Emits when the handshake derives its session keys. */
  private readonly keysDerived = new Subject<void>();
  /** Reports each time the handshake derives its session keys. */
  readonly keysDerived$: Observable<void> = this.keysDerived.asObservable();

  /** Reports that the handshake derived its session keys. */
  reportKeysDerived(): void {
    this.keysDerived.next();
  }
}
