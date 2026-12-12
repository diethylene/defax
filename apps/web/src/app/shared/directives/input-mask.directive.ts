import { Directive, ElementRef, inject, input, signal } from '@angular/core';
import type { InputMask } from '@web/shared/types/input-mask.type';
import { mapCaret } from '@web/shared/utils/map-caret.util';

/** Directive that applies a mask to its input host's text as the user types or pastes. */
@Directive({
  selector: 'input[appInputMask]',
  host: {
    '(input)': 'onInput($event)',
    '(compositionstart)': 'onCompositionStart()',
    '(compositionend)': 'onCompositionEnd()',
  },
})
export class InputMaskDirective {
  /** Mask applied to the host input's text. */
  readonly appInputMask = input.required<InputMask>();

  /** The input element the directive is attached to. */
  private readonly host = inject<ElementRef<HTMLInputElement>>(ElementRef);
  /** Whether an IME composition is open, which holds the mask until it closes. */
  private readonly composing = signal(false);

  /**
   * Applies the mask after an edit the browser reports, unless a composition holds it.
   * @param event Input event the browser reported for the edit.
   */
  onInput(event: InputEvent): void {
    const held = this.composing() || event.isComposing;
    if (held) return;
    this.applyMask();
  }

  /** Holds the mask while an IME composition is open, whatever the input event says. */
  onCompositionStart(): void {
    this.composing.set(true);
  }

  /** Applies the held mask once the composition closes. */
  onCompositionEnd(): void {
    this.composing.set(false);
    this.applyMask();
  }

  /** Rewrites the host input's text with the mask, restores the caret, and reports the rewrite. */
  private applyMask(): void {
    const input = this.host.nativeElement;
    const raw = input.value;
    const mask = this.appInputMask();
    const masked = mask(raw);
    if (masked === raw) return;
    const caret = input.selectionStart ?? raw.length;
    const mapped = mapCaret(mask, raw, caret);
    input.value = masked;
    input.setSelectionRange(mapped, mapped);
    // [formField] reads the host value on its own input listener, so re-report the rewrite.
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }
}
