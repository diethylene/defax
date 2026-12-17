import type { Meta, StoryObj } from '@storybook/angular-vite';
import { ChunkLegendComponent } from './chunk-legend.component';

/** Chunk legend with and without the failed badge. */
const meta: Meta<ChunkLegendComponent> = {
  title: 'Redesign/ChunkLegend',
  component: ChunkLegendComponent,
  tags: ['autodocs'],
  render: (args) => ({
    props: args,
    template: '<div class="p-4"><app-chunk-legend [failed]="failed"></app-chunk-legend></div>',
  }),
  args: {
    failed: false,
  },
};

export default meta;
/** One chunk legend story. */
type Story = StoryObj<ChunkLegendComponent>;

/** Legend without failures. */
export const Default: Story = {};

/** Legend with the failed badge. */
export const WithFailed: Story = { args: { failed: true } };
