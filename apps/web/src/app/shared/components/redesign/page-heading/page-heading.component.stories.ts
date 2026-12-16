import type { Meta, StoryObj } from '@storybook/angular-vite';
import { PageHeadingComponent } from './page-heading.component';

/** Page heading with a title and a projected description. */
const meta: Meta<PageHeadingComponent> = {
  title: 'Redesign/PageHeading',
  component: PageHeadingComponent,
  tags: ['autodocs'],
  render: (args) => ({
    props: args,
    template:
      '<app-page-heading [heading]="heading">It goes straight to the other device. Nothing is uploaded or stored on a server.</app-page-heading>',
  }),
  args: {
    heading: 'Send a File',
  },
};

export default meta;
/** One page heading story. */
type Story = StoryObj<PageHeadingComponent>;

/** Page heading with a title and description. */
export const Default: Story = {};
