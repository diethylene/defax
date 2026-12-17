import type { Meta, StoryObj } from '@storybook/angular-vite';
import { StatusDotComponent } from '../status-dot/status-dot.component';
import { StatTileComponent } from './stat-tile.component';

/** Stat tile in its plain, sparkline, and linked states. */
const meta: Meta<StatTileComponent> = {
  title: 'Redesign/StatTile',
  component: StatTileComponent,
  tags: ['autodocs'],
  render: (args) => ({
    props: args,
    template:
      '<div class="w-56 p-4"><app-stat-tile [label]="label" [value]="value" [tone]="tone"></app-stat-tile></div>',
  }),
  args: {
    label: 'Average Speed',
    value: '3.9 MB/s',
  },
};

export default meta;
/** One stat tile story. */
type Story = StoryObj<StatTileComponent>;

/** Label and value only. */
export const Plain: Story = {};

/** Tile with a status dot after the value. */
export const WithTone: Story = {
  args: {
    label: 'Route',
    value: 'Direct',
    tone: 'success',
  },
};

/** Tile with a projected sparkline. */
export const WithSparkline: Story = {
  render: (args) => ({
    props: args,
    template: `
      <div class="w-56 p-4">
        <app-stat-tile [label]="label" [value]="value" [tone]="tone">
          <svg
            class="h-8 w-full text-success"
            viewBox="0 0 100 32"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <polyline
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              points="0,24 15,20 30,22 45,14 60,16 75,8 100,4"
            />
          </svg>
        </app-stat-tile>
      </div>
    `,
  }),
};

/** Tile with a status dot and a link. */
export const WithDotAndLink: Story = {
  args: {
    label: 'Route',
    value: 'Direct',
  },
  render: (args) => ({
    props: args,
    moduleMetadata: { imports: [StatusDotComponent] },
    template: `
      <div class="w-56 p-4">
        <app-stat-tile [label]="label" [value]="value" [tone]="tone">
          <span class="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
            <app-status-dot tone="success" />
            <a
              href="#"
              class="underline underline-offset-4 transition-colors duration-150 ease-out hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
              >About Routes</a
            >
          </span>
        </app-stat-tile>
      </div>
    `,
  }),
};
