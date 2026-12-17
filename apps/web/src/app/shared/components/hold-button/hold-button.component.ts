import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';
import { outputToObservable, takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmSpinner } from '@spartan-ng/helm/spinner';
import * as Match from 'effect/Match';
import { filter, fromEvent, map, merge, share, switchMap, takeUntil, tap, timer } from 'rxjs';
import { ConfirmPressDirective } from '../../directives/confirm-press.directive';
import { ShortcutKbdComponent } from '../shortcut-kbd/shortcut-kbd.component';
import { HoldButtonStore } from './hold-button.store';

/** Keys that start a hold from the keyboard. */
const HOLD_KEYS = new Set(['Enter', ' ']);

/** Event that moves the hold state. */
type HoldEvent =
  | { readonly kind: 'start' }
  | { readonly kind: 'release' }
  | { readonly kind: 'complete' }
  | { readonly kind: 'reset' };

/**
 * Tells whether a key starts a hold.
 * @param key Key from a keyboard event.
 * @returns True for Enter and Space.
 */
const isHoldKey = (key: string): boolean => HOLD_KEYS.has(key);

/** Primary button that fills while held and emits when the hold completes. */
@Component({
  selector: 'app-hold-button',
  imports: [HlmButton, HlmSpinner, NgTemplateOutlet, ShortcutKbdComponent],
  providers: [HoldButtonStore],
  hostDirectives: [ConfirmPressDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './hold-button.component.html',
})
export class HoldButtonComponent {
  /** Visible button text; assistive activation swaps it for the confirm prompt. */
  readonly label = input.required<string>();
  /** How long the hold must last to emit, in milliseconds. */
  readonly duration = input(800);
  /** How long the success state shows before returning to idle, in milliseconds. */
  readonly successDuration = input(1500);
  /** Shortcut keys shown beside the label. */
  readonly keys = input<readonly string[]>(['Enter']);
  /** Whether the button ignores input. */
  readonly disabled = input(false);
  /** Whether the button waits for something before the hold can start, showing a spinner and blocking the hold. */
  readonly pending = input(false);
  /** Emits when the hold completes or the assistive confirmation succeeds. */
  readonly held = output<void>();

  /** State of the hold fill. */
  readonly store = inject(HoldButtonStore);
  /** Confirmation state used by assistive technology clicks. */
  private readonly confirmPress = inject(ConfirmPressDirective, { host: true });
  /** Host element that carries the pointer and keyboard streams. */
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  /** Document that ends a hold when the pointer or key is released outside the button. */
  private readonly document = inject(DOCUMENT);
  /** Tear-down scope that stops the streams and timers. */
  private readonly destroyRef = inject(DestroyRef);
  /** Native button element inside the component. */
  private readonly button = viewChild.required<ElementRef<HTMLButtonElement>>('button');

  /** Whether the assistive fallback is armed for a second activation. */
  protected readonly armed = this.confirmPress.armed;
  /** Whether the button ignores input or waits before the hold can start. */
  protected readonly blocked = computed(() => this.disabled() || this.pending());
  /** Whether the pending spinner shows in place of the shortcut keys. */
  protected readonly showSpinner = computed(() => !this.armed() && this.pending());
  /** Whether the shortcut keys show beside the label. */
  protected readonly showShortcut = computed(() => !this.armed() && !this.pending());
  /** Button text for the current confirmation state. */
  protected readonly displayLabel = computed(() =>
    this.armed() ? 'Press Again to Confirm' : this.label(),
  );
  /** Accessible name that describes the hold or the armed confirmation. */
  protected readonly ariaLabel = computed(() =>
    this.armed()
      ? 'Press Again to Confirm'
      : `Press and hold for ${this.duration() / 1000} seconds`,
  );
  /** Hold fill widens over the hold duration; otherwise the default ease-out applies. */
  protected readonly holdTransitionDuration = computed(() =>
    this.store.holding() ? `${this.duration()}ms` : null,
  );
  /** Inline hold fill grows linearly; success and reset use the default ease-out. */
  protected readonly holdTransitionTiming = computed(() =>
    this.store.holding() ? 'linear' : null,
  );
  /** Clips the overlay label to the current fill width so text inverts over the green. */
  protected readonly labelClipPath = computed(() =>
    this.store.holding() || this.store.completed() ? 'inset(0 0% 0 0)' : 'inset(0 100% 0 0)',
  );

  /** Creates the hold streams and wires the assistive-click fallback. */
  constructor() {
    const host = this.host.nativeElement;
    const pointerStart$ = fromEvent<PointerEvent>(host, 'pointerdown').pipe(
      filter((event) => event.button === 0 && !this.blocked()),
      map(() => ({ kind: 'start' }) as const),
    );
    const keyStart$ = fromEvent<KeyboardEvent>(host, 'keydown').pipe(
      filter((event) => isHoldKey(event.key)),
      tap((event) => event.preventDefault()),
      filter((event) => !event.repeat && !this.blocked()),
      map(() => ({ kind: 'start' }) as const),
    );
    const start$ = merge(pointerStart$, keyStart$).pipe(
      filter(() => !this.store.completed()),
      share(),
    );
    const disabled$ = toObservable(this.blocked).pipe(
      filter((blocked) => blocked),
      map(() => ({ kind: 'release' }) as const),
    );
    const release$ = merge(
      fromEvent(host, 'pointerleave'),
      fromEvent(host, 'focusout'),
      fromEvent(this.document, 'pointerup'),
      fromEvent(this.document, 'pointercancel'),
      fromEvent<KeyboardEvent>(this.document, 'keyup').pipe(
        filter((event) => isHoldKey(event.key)),
      ),
      disabled$,
    ).pipe(
      map(() => ({ kind: 'release' }) as const),
      share(),
    );
    const complete$ = start$.pipe(
      switchMap(() =>
        timer(this.duration()).pipe(
          map(() => ({ kind: 'complete' }) as const),
          takeUntil(release$),
        ),
      ),
      share(),
    );
    const reset$ = complete$.pipe(
      switchMap(() => timer(this.successDuration()).pipe(map(() => ({ kind: 'reset' }) as const))),
    );

    merge(start$, release$, complete$, reset$)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((event) => this.handleHoldEvent(event));

    outputToObservable(this.confirmPress.confirmed)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.held.emit());

    fromEvent<MouseEvent>(host, 'click')
      .pipe(
        filter((event) => event.detail === 0),
        filter(() => !this.blocked()),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => this.confirmPress.press());
  }

  /** Focuses the inner button. */
  focus(): void {
    this.button().nativeElement.focus();
  }

  /**
   * Applies one hold event to the store and emits a completed hold.
   * @param event Hold event to apply.
   */
  private handleHoldEvent(event: HoldEvent): void {
    Match.value(event.kind).pipe(
      Match.when('start', () => this.store.begin()),
      Match.when('release', () => this.store.release()),
      Match.when('complete', () => {
        this.store.complete();
        this.held.emit();
      }),
      Match.when('reset', () => this.store.reset()),
      Match.exhaustive,
    );
  }
}
