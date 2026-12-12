import { Component, type ElementRef, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormField, form } from '@angular/forms/signals';
import { InputMaskDirective } from '@web/shared/directives/input-mask.directive';
import type { InputMask } from '@web/shared/types/input-mask.type';
import { describe, expect, it } from 'vitest';

/**
 * Masks text to its digits, with a dash after the third one once a fourth arrives.
 * @param raw Text to mask.
 * @returns The masked text.
 */
const dashAfterThreeDigits: InputMask = (raw) => {
  const digits = raw.replaceAll(/[^0-9]/g, '');
  return digits.length > 3 ? `${digits.slice(0, 3)}-${digits.slice(3)}` : digits;
};

/** Host component binding a masked input to a signal form field. */
@Component({
  imports: [FormField, InputMaskDirective],
  template: `<input #code [formField]="codeForm.code" [appInputMask]="mask" />`,
})
class MaskedInputHostComponent {
  /** The masked input element. */
  readonly inputElement = viewChild.required<ElementRef<HTMLInputElement>>('code');
  /** Form model; the form writes straight into it. */
  readonly model = signal({ code: '' });
  /** Code field bound to the input. */
  readonly codeForm = form(this.model);
  /** Mask applied to the input. */
  readonly mask = dashAfterThreeDigits;
}

/**
 * Renders the host component.
 * @returns The rendered fixture.
 */
const render = () => {
  const fixture = TestBed.createComponent(MaskedInputHostComponent);
  fixture.detectChanges();
  return fixture;
};

/**
 * Sets the text and caret the browser reports after an edit, then reports the edit.
 * @param input Host input to edit.
 * @param raw Text the user left in the input.
 * @param caret Caret index after the edit.
 */
const editTo = (input: HTMLInputElement, raw: string, caret: number): void => {
  input.value = raw;
  input.setSelectionRange(caret, caret);
  input.dispatchEvent(new Event('input', { bubbles: true }));
};

describe('InputMaskDirective', () => {
  describe('success', () => {
    it('writes the masked text into the form model', () => {
      const fixture = render();
      editTo(fixture.componentInstance.inputElement().nativeElement, '1234', 4);

      expect(fixture.componentInstance.model().code).toBe('123-4');
    });

    it('restores the caret after an inserted dash', () => {
      const fixture = render();
      const input = fixture.componentInstance.inputElement().nativeElement;
      editTo(input, '1234', 4);

      expect(input.selectionStart).toBe(5);
      expect(input.selectionEnd).toBe(5);
    });

    it('restores the caret mid-string after an edit', () => {
      const fixture = render();
      const input = fixture.componentInstance.inputElement().nativeElement;
      editTo(input, '12-345', 4);

      expect(input.value).toBe('123-45');
      expect(input.selectionStart).toBe(3);
    });

    it('leaves the text alone while an IME composition is open', () => {
      const fixture = render();
      const input = fixture.componentInstance.inputElement().nativeElement;
      input.dispatchEvent(new Event('compositionstart', { bubbles: true }));
      editTo(input, '1234', 4);

      expect(input.value).toBe('1234');
    });

    it('reformats the text once the composition ends', () => {
      const fixture = render();
      const input = fixture.componentInstance.inputElement().nativeElement;
      input.dispatchEvent(new Event('compositionstart', { bubbles: true }));
      editTo(input, '1234', 4);
      input.dispatchEvent(new Event('compositionend', { bubbles: true }));

      expect(input.value).toBe('123-4');
      expect(input.selectionStart).toBe(5);
      expect(fixture.componentInstance.model().code).toBe('123-4');
    });
  });

  describe('regressions', () => {
    it('holds the mask while an input event reports an open composition', () => {
      const fixture = render();
      const input = fixture.componentInstance.inputElement().nativeElement;
      input.value = '1234';
      input.setSelectionRange(4, 4);
      input.dispatchEvent(new InputEvent('input', { bubbles: true, isComposing: true }));

      expect(input.value).toBe('1234');
    });
  });
});
