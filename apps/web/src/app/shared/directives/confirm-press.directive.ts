import { computed, DestroyRef, Directive, inject, input, output } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import * as Match from 'effect/Match';
import { concat, map, of, Subject, scan, switchMap, tap, timer } from 'rxjs';

/** State of the two-step confirmation. */
interface ConfirmState {
  /** Whether the next press confirms instead of arming. */
  readonly armed: boolean;
  /** Whether the last press confirmed. */
  readonly confirmed: boolean;
}

/** Event that moves the confirmation state. */
type ConfirmEvent = { readonly kind: 'press' } | { readonly kind: 'expired' };

/** Starting point before any press. */
const INITIAL_CONFIRM_STATE: ConfirmState = { armed: false, confirmed: false };

/**
 * Applies one press or expiry event to the confirmation state.
 * @param state Current confirmation state.
 * @param event Event to apply.
 * @returns Next confirmation state.
 */
const reduceConfirmState = (state: ConfirmState, event: ConfirmEvent): ConfirmState =>
  Match.value(event.kind).pipe(
    Match.when('press', () =>
      Match.value(state.armed).pipe(
        Match.when(true, () => ({ armed: false, confirmed: true })),
        Match.when(false, () => ({ armed: true, confirmed: false })),
        Match.exhaustive,
      ),
    ),
    Match.when('expired', () => ({ armed: false, confirmed: false })),
    Match.exhaustive,
  );

/** Arm-then-confirm directive that confirms a second press within a window. */
@Directive({
  selector: '[appConfirmPress]',
  exportAs: 'appConfirmPress',
})
export class ConfirmPressDirective {
  /** How long a first press stays armed, in milliseconds. */
  readonly confirmWindow = input(3000);
  /** Emits when a second press lands within the window. */
  readonly confirmed = output<void>();

  /** Press events sent by callers. */
  private readonly presses$ = new Subject<void>();
  /** Tear-down scope that stops the pending expiry timer. */
  private readonly destroyRef = inject(DestroyRef);
  /** Confirmation state driven by presses and expiry. */
  private readonly state = toSignal(
    this.presses$.pipe(
      switchMap(() =>
        concat(
          of<ConfirmEvent>({ kind: 'press' }),
          timer(this.confirmWindow()).pipe(map(() => ({ kind: 'expired' }) as const)),
        ),
      ),
      scan(reduceConfirmState, INITIAL_CONFIRM_STATE),
      tap((state) => {
        if (state.confirmed) this.confirmed.emit();
      }),
      takeUntilDestroyed(this.destroyRef),
    ),
    { initialValue: INITIAL_CONFIRM_STATE },
  );

  /** Whether the next press confirms instead of arming. */
  readonly armed = computed(() => this.state().armed);

  /** Arms the directive, or confirms when it is already armed. */
  press(): void {
    this.presses$.next();
  }
}
