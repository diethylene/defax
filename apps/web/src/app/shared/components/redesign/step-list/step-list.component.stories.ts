import type { Meta, StoryObj } from '@storybook/angular-vite';
import type { StepItem } from './step-item.interface';
import { StepListComponent } from './step-list.component';

/** Steps shown by the step list stories. */
const steps: StepItem[] = [
  { title: 'Choose a file', description: 'Pick the file you want to send.' },
  { title: 'Share the code', description: 'Read the code to the other device.' },
  { title: 'Compare the number', description: 'Confirm both screens match.' },
];

/** Numbered steps shown inline or as cards. */
const meta: Meta<StepListComponent> = {
  title: 'Redesign/StepList',
  component: StepListComponent,
  tags: ['autodocs'],
  render: (args) => ({
    props: args,
    template:
      '<div class="w-full max-w-3xl p-4"><app-step-list [steps]="steps" [current]="current" [variant]="variant"></app-step-list></div>',
  }),
  argTypes: {
    variant: {
      control: 'select',
      options: ['inline', 'card'],
    },
  },
  args: {
    steps,
    current: 2,
    variant: 'inline',
  },
};

export default meta;
/** One step list story. */
type Story = StoryObj<StepListComponent>;

/** Inline rows with the second step ringed. */
export const InlineWithCurrent: Story = {};

/** Three cards with the current step ringed. */
export const Cards: Story = {
  args: { variant: 'card' },
};
