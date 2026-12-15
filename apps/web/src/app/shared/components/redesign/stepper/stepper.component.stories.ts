import type { Meta, StoryObj } from '@storybook/angular-vite';
import { StepperComponent } from './stepper.component';

/** Sender step labels. */
const senderSteps: readonly string[] = ['File', 'Code', 'Verify', 'Transfer', 'Done'];

/** Stepper in each current step, its bar variant, and its all-done state. */
const meta: Meta<StepperComponent> = {
  title: 'Redesign/Stepper',
  component: StepperComponent,
  tags: ['autodocs'],
  render: (args) => ({
    props: args,
    template:
      '<div class="p-4"><app-stepper [steps]="steps" [current]="current" [variant]="variant"></app-stepper></div>',
  }),
  argTypes: {
    variant: {
      control: 'select',
      options: ['circles', 'bar'],
    },
  },
  args: {
    steps: senderSteps,
    current: 1,
    variant: 'circles',
  },
};

export default meta;
/** One stepper story. */
type Story = StoryObj<StepperComponent>;

/** File step current. */
export const StepFile: Story = { args: { current: 1 } };

/** Code step current. */
export const StepCode: Story = { args: { current: 2 } };

/** Verify step current. */
export const StepVerify: Story = { args: { current: 3 } };

/** Transfer step current. */
export const StepTransfer: Story = { args: { current: 4 } };

/** Done step current. */
export const StepDone: Story = { args: { current: 5 } };

/** Segment bar on the verify step. */
export const Bar: Story = { args: { current: 3, variant: 'bar' } };

/** Every step done. */
export const AllDone: Story = { args: { current: 6 } };
