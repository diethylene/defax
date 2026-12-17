import { afterNextRender, Directive, ElementRef, inject } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { WordInputComponent } from './word-input.component';

/** Focuses the word input so the popover listbox opens in stories. */
@Directive({
  selector: '[storyWordInputFocus]',
})
class StoryWordInputFocusDirective {
  /** Host element that contains the input. */
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Focuses the inner input after render. */
  constructor() {
    afterNextRender(() => {
      const input = this.host.nativeElement.querySelector('input');
      if (input instanceof HTMLInputElement) input.focus();
    });
  }
}

/** Word input in its empty, matching, valid, invalid, and chips states. */
const meta: Meta<WordInputComponent> = {
  title: 'Redesign/WordInput',
  component: WordInputComponent,
  tags: ['autodocs'],
  render: (args) => ({
    props: args,
    moduleMetadata: { imports: [StoryWordInputFocusDirective] },
    template: `
      <div class="w-80 p-4">
        <app-word-input
          storyWordInputFocus
          [inputId]="inputId"
          [label]="label"
          [value]="value"
          [suggestions]="suggestions"
          [vocabularySize]="vocabularySize"
          [mode]="mode"
          [invalid]="invalid"
          [touched]="touched"
          [errors]="errors"
        />
      </div>
    `,
  }),
  args: {
    inputId: 'word-input',
    label: 'Word 1',
    value: '',
    suggestions: [],
    vocabularySize: 256,
    mode: 'popover',
    invalid: false,
    touched: false,
    errors: [],
  },
  argTypes: {
    mode: {
      control: 'select',
      options: ['popover', 'chips'],
    },
  },
};

export default meta;
/** One word input story. */
type Story = StoryObj<WordInputComponent>;

/** Empty word input. */
export const Empty: Story = {};

/** Partial text with one matching suggestion and ghost text. */
export const PartialOneMatch: Story = {
  args: {
    value: 'or',
    suggestions: ['orca'],
  },
};

/** Partial text with several matching suggestions. */
export const SeveralMatches: Story = {
  args: {
    value: 'or',
    suggestions: ['orca', 'orbit', 'orange'],
  },
};

/** Valid complete word. */
export const Valid: Story = {
  args: {
    value: 'orca',
    suggestions: [],
    touched: true,
  },
};

/** Invalid word with a one-line reason. */
export const Invalid: Story = {
  args: {
    value: 'zz',
    suggestions: [],
    touched: true,
    invalid: true,
    errors: [{ kind: 'vocabulary', message: 'That word is not in the list.' }],
  },
};

/** Touched empty word asking for a code word. */
export const TouchedEmpty: Story = {
  args: {
    value: '',
    suggestions: [],
    touched: true,
    invalid: true,
    errors: [{ kind: 'standardSchema', message: 'Enter a code word.' }],
  },
};

/** Mobile chips view capped at three suggestions with the total match count. */
export const Chips: Story = {
  args: {
    value: 'or',
    suggestions: ['orca', 'orbit', 'orange', 'orchard'],
    mode: 'chips',
  },
};

/** Mobile chips row hidden when the value is already a whole word. */
export const ChipsWholeWord: Story = {
  args: {
    value: 'orca',
    suggestions: ['orca', 'orbit', 'orange'],
    mode: 'chips',
  },
};
