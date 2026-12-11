import type { Meta, StoryObj } from '@storybook/angular-vite';
import { WarningArtworkComponent } from './warning-artwork.component';

/** Warning artwork in the colour the failure screen gives it. */
const meta: Meta<WarningArtworkComponent> = {
  title: 'Shared/WarningArtwork',
  component: WarningArtworkComponent,
  render: () => ({
    template: '<app-warning-artwork class="text-destructive" />',
  }),
};

export default meta;
/** One warning artwork story. */
type Story = StoryObj<WarningArtworkComponent>;

/** Artwork in the destructive red the failure screen uses. */
export const Destructive: Story = {};

/** Artwork over the muted surface, where the rings are easiest to see. */
export const OnMutedSurface: Story = {
  render: () => ({
    template:
      '<div class="flex items-center justify-center rounded-xl bg-muted p-8"><app-warning-artwork class="text-destructive" /></div>',
  }),
};
