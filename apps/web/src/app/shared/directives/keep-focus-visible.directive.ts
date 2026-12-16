import { DestroyRef, Directive, ElementRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { fromEvent, merge } from 'rxjs';

/** Input types that do not open a text keyboard. */
const NON_TEXT_INPUT_TYPES: ReadonlySet<string> = new Set(['button', 'checkbox', 'radio']);

/**
 * Checks whether an element accepts text entry.
 * @param element Element to check.
 * @returns Whether typing opens a text keyboard for the element.
 */
const isTextEntry = (element: Element | null): element is HTMLElement =>
  element instanceof HTMLElement &&
  (element.isContentEditable ||
    element instanceof HTMLTextAreaElement ||
    (element instanceof HTMLInputElement && !NON_TEXT_INPUT_TYPES.has(element.type)));

/** Scrolls the focused text field into view while the on-screen keyboard is open. */
@Directive({
  selector: '[appKeepFocusVisible]',
})
export class KeepFocusVisibleDirective {
  /** Host scroll container whose viewport follows the focused field. */
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  /** Tears down the viewport and focus subscriptions with the host. */
  private readonly destroyRef = inject(DestroyRef);

  /** Listens for keyboard and focus changes while the host is alive. */
  constructor() {
    const viewport = window.visualViewport;
    if (viewport === null) return;
    merge(fromEvent(viewport, 'resize'), fromEvent<FocusEvent>(this.host.nativeElement, 'focusin'))
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.scheduleScroll());
  }

  /** Schedules a scroll to the focused text field after the next animation frame. */
  private scheduleScroll(): void {
    if (!this.keyboardOpen()) return;
    const active = document.activeElement;
    if (!isTextEntry(active)) return;
    requestAnimationFrame(() => this.scrollTo(active));
  }

  /**
   * Checks whether the on-screen keyboard is open.
   * @returns Whether the visual viewport is inset by the keyboard.
   */
  private keyboardOpen(): boolean {
    const viewport = window.visualViewport;
    if (viewport === null) return false;
    return window.innerHeight - viewport.height - viewport.offsetTop > 0;
  }

  /**
   * Scrolls the host so the element sits near its top.
   * @param element Focused element to bring into view.
   */
  private scrollTo(element: HTMLElement): void {
    const host = this.host.nativeElement;
    const offset =
      element.getBoundingClientRect().top - host.getBoundingClientRect().top + host.scrollTop - 40;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    host.scrollTo({ top: Math.max(0, offset), behavior: reducedMotion ? 'auto' : 'smooth' });
  }
}
