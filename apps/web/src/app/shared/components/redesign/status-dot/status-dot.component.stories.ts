import type { Meta, StoryObj } from '@storybook/angular-vite';
import { StatusDotComponent } from './status-dot.component';

/** Status dot in each tone and its pulsing state. */
const meta: Meta<StatusDotComponent> = {
  title: 'Redesign/StatusDot',
  component: StatusDotComponent,
  tags: ['autodocs'],
  render: (args) => ({
    props: args,
    template:
      '<div class="flex items-center p-4"><app-status-dot [tone]="tone" [pulse]="pulse" [label]="label"></app-status-dot></div>',
  }),
  argTypes: {
    tone: {
      control: 'select',
      options: ['success', 'warning', 'muted', 'destructive'],
    },
  },
  args: {
    tone: 'muted',
    pulse: false,
  },
};

export default meta;
/** One status dot story. */
type Story = StoryObj<StatusDotComponent>;

/** Success tone. */
export const Success: Story = { args: { tone: 'success' } };

/** Warning tone. */
export const Warning: Story = { args: { tone: 'warning' } };

/** Muted tone. */
export const Muted: Story = { args: { tone: 'muted' } };

/** Destructive tone. */
export const Destructive: Story = { args: { tone: 'destructive' } };

/** Pulsing success dot. */
export const Pulse: Story = { args: { tone: 'success', pulse: true } };
