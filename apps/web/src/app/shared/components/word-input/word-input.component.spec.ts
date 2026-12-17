import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormField, form, validateStandardSchema } from '@angular/forms/signals';
import * as Schema from 'effect/Schema';
import { describe, expect, it } from 'vitest';
import { WordInputComponent } from './word-input.component';

/** Form model with one word field. */
interface WordModel {
  /** Word typed into the field. */
  readonly word: string;
}

/** Schema accepting only the word 'orca'. */
const WordSchema = Schema.Struct({
  /** Word typed into the field. */
  word: Schema.String.pipe(
    Schema.check(
      Schema.makeFilter((word: string): string | boolean =>
        word === 'orca' ? true : 'Not a code word. Check the spelling.',
      ),
    ),
  ),
});

/** Standard schema adapter for the word model. */
const WordStandardSchema = Schema.toStandardSchemaV1(WordSchema);

/** Host component binding a word input to a signal form field. */
@Component({
  imports: [FormField, WordInputComponent],
  template: `
    <app-word-input
      [formField]="codeForm.word"
      label="Word 1"
      inputId="word-1"
      [suggestions]="['orca']"
      [vocabularySize]="1"
    />
  `,
})
class WordInputHostComponent {
  /** Form model; the form writes straight into it. */
  readonly model = signal<WordModel>({ word: '' });
  /** Word field bound to the word input and validated by the schema. */
  readonly codeForm = form(this.model, (path) => {
    // Angular calls function-valued schemas as logic functions, and Effect's standard schema is callable.
    validateStandardSchema(path, () => WordStandardSchema);
  });
}

/**
 * Renders the host component.
 * @returns The rendered fixture.
 */
const render = () => {
  const fixture = TestBed.createComponent(WordInputHostComponent);
  fixture.detectChanges();
  return fixture;
};

/**
 * Finds the text input inside the rendered host.
 * @param host Rendered host element.
 * @returns The text input element.
 */
const textInputIn = (host: HTMLElement): HTMLInputElement => {
  const input = host.querySelector('input');
  if (!(input instanceof HTMLInputElement)) throw new Error('Expected a text input.');
  return input;
};

describe('WordInputComponent', () => {
  describe('regressions', () => {
    it('shows the invalid state and message for a touched non-word, never the check', () => {
      const fixture = render();
      const input = textInputIn(fixture.nativeElement);
      input.value = 'zz';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('blur'));
      fixture.detectChanges();

      const group = fixture.nativeElement.querySelector('[hlmInputGroup]');
      const error = fixture.nativeElement.querySelector('hlm-field-error');
      const check = fixture.nativeElement.querySelector('ng-icon');
      expect(group?.getAttribute('data-state')).toBe('invalid');
      expect(error?.textContent).toContain('Not a code word. Check the spelling.');
      expect(check).toBeNull();
    });
  });
});
