import type { Meta, StoryObj } from '@storybook/angular-vite';
import { CodeDisplayComponent } from './code-display.component';

/** Full code shown by default: six digits and two words. */
const fullDigits = '482913';
/** Words shown with the full code. */
const fullWords = ['apple', 'orca'];

/** Receive code and verification number displays. */
const meta: Meta<CodeDisplayComponent> = {
  title: 'Redesign/CodeDisplay',
  component: CodeDisplayComponent,
  tags: ['autodocs'],
  render: (args) => ({
    props: args,
    template:
      '<div class="w-full max-w-lg p-4"><app-code-display [digits]="digits" [words]="words" [split]="split" [label]="label" [size]="size"></app-code-display></div>',
  }),
  args: {
    digits: fullDigits,
    words: fullWords,
    split: 3,
    label: 'Receive code',
    size: 'default',
  },
};

export default meta;
/** One code display story. */
type Story = StoryObj<CodeDisplayComponent>;

/** Full receive code with digits and words. */
export const FullCode: Story = {};

/** Verification number with digits only. */
export const SasOnly: Story = {
  args: {
    digits: '317052',
    words: [],
    label: 'Verification number',
  },
};

/** Full code in a narrow mobile-width container. */
export const MobileWidth: Story = {
  render: (args) => ({
    props: args,
    template:
      '<div class="w-72 max-w-full p-4"><app-code-display [digits]="digits" [words]="words" [split]="split" [label]="label" [size]="size"></app-code-display></div>',
  }),
};

/** Full code in the large size. */
export const Large: Story = {
  args: {
    size: 'lg',
  },
};

/** Large code in a narrow phone-width container. */
export const LargePhone: Story = {
  args: {
    size: 'lg',
  },
  render: (args) => ({
    props: args,
    template:
      '<div class="w-80 max-w-full p-4"><app-code-display [digits]="digits" [words]="words" [split]="split" [label]="label" [size]="size"></app-code-display></div>',
  }),
};
