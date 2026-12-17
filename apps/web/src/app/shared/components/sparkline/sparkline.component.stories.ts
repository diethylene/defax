import type { Meta, StoryObj } from '@storybook/angular-vite';
import { SparklineComponent } from './sparkline.component';

/** Steady 60-sample series. */
const steadySamples: readonly number[] = Array.from(
  { length: 60 },
  (_, index) => 48 + Math.sin(index / 5) * 2 + (index % 3) * 0.4,
);

/** Rising 60-sample series. */
const risingSamples: readonly number[] = Array.from(
  { length: 60 },
  (_, index) => 12 + index * 1.6 + Math.sin(index / 4) * 1.5,
);

/** Formats a sample in megabytes per second. */
const formatSpeed = (value: number): string => `${value.toFixed(1)} MB/s`;

/** Sparkline in steady, rising, and empty states. */
const meta: Meta<SparklineComponent> = {
  title: 'Redesign/Sparkline',
  component: SparklineComponent,
  tags: ['autodocs'],
  render: (args) => ({
    props: { ...args, format: formatSpeed },
    template:
      '<div class="w-64 p-4"><app-sparkline [samples]="samples" [label]="label" [format]="format" [height]="height"></app-sparkline></div>',
  }),
  args: {
    samples: steadySamples,
    label: 'Speed',
    height: 48,
  },
};

export default meta;
/** One sparkline story. */
type Story = StoryObj<SparklineComponent>;

/** Steady samples. */
export const Steady: Story = {};

/** Rising samples. */
export const Rising: Story = { args: { samples: risingSamples } };

/** Compact sparkline. */
export const Compact: Story = { args: { height: 24 } };

/** No samples. */
export const Empty: Story = { args: { samples: [] } };
