import type { Meta, StoryObj } from '@storybook/angular-vite';
import { ToneBadgeComponent } from './tone-badge.component';

/** Tone badge in each tone with dot and pulse states. */
const meta: Meta<ToneBadgeComponent> = {
  title: 'Redesign/ToneBadge',
  component: ToneBadgeComponent,
  tags: ['autodocs'],
  render: (args) => ({
    props: args,
    template:
      '<div class="flex items-center p-4"><app-tone-badge [tone]="tone" [dot]="dot" [pulse]="pulse">Signaling 38 ms</app-tone-badge></div>',
  }),
  argTypes: {
    tone: {
      control: 'select',
      options: ['neutral', 'success', 'warning', 'muted', 'destructive'],
    },
  },
  args: {
    tone: 'neutral',
    dot: false,
    pulse: false,
  },
};

export default meta;
/** One tone badge story. */
type Story = StoryObj<ToneBadgeComponent>;

/** Neutral tone. */
export const Neutral: Story = { args: { tone: 'neutral' } };

/** Success tone. */
export const Success: Story = { args: { tone: 'success' } };

/** Warning tone. */
export const Warning: Story = { args: { tone: 'warning' } };

/** Muted tone. */
export const Muted: Story = { args: { tone: 'muted' } };

/** Destructive tone. */
export const Destructive: Story = { args: { tone: 'destructive' } };

/** Badge led by a status dot. */
export const WithDot: Story = { args: { tone: 'success', dot: true } };

/** Badge led by a pulsing status dot. */
export const Pulsing: Story = { args: { tone: 'warning', dot: true, pulse: true } };
