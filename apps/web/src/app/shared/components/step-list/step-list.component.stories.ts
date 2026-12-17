import type { Meta, StoryObj } from '@storybook/angular-vite';
import type { StepItem } from './step-item.interface';
import { StepListComponent } from './step-list.component';

/** Steps shown by the step list stories. */
const steps: StepItem[] = [
  {
    title: 'Choose a file',
    description: 'Pick the file you want to send.',
    hint: 'Add Your File Now',
  },
  {
    title: 'Share the code',
    description: 'Read the code to the other device.',
    hint: '6 Digits, 2 Words',
  },
  {
    title: 'Compare the number',
    description: 'Confirm both screens match.',
    hint: 'Match 6 Digits',
  },
];

/** Numbered steps shown inline, as cards, or as separated rows. */
const meta: Meta<StepListComponent> = {
  title: 'Redesign/StepList',
  component: StepListComponent,
  tags: ['autodocs'],
  render: (args) => ({
    props: args,
    template:
      '<div class="w-full max-w-3xl p-4"><app-step-list [steps]="steps" [variant]="variant"></app-step-list></div>',
  }),
  argTypes: {
    variant: {
      control: 'select',
      options: ['inline', 'card', 'rows'],
    },
  },
  args: {
    steps,
    variant: 'inline',
  },
};

export default meta;
/** One step list story. */
type Story = StoryObj<StepListComponent>;

/** Inline rows. */
export const Inline: Story = {};

/** Three cards. */
export const Cards: Story = {
  args: { variant: 'card' },
};

/** Separated rows with trailing hints. */
export const Rows: Story = {
  args: { variant: 'rows' },
};
