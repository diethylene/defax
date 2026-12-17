import { provideIcons } from '@ng-icons/core';
import { lucideEye, lucideEyeOff } from '@ng-icons/lucide';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { CheckListComponent } from './check-list.component';

/** Statements shown by the check list stories. */
const statements = [
  'That two devices connected, and when',
  'That the file matches on both sides',
  'That nobody is in the middle',
];

/** Check list with eye and eye-off icons. */
const meta: Meta<CheckListComponent> = {
  title: 'Redesign/CheckList',
  component: CheckListComponent,
  tags: ['autodocs'],
  applicationConfig: {
    providers: [provideIcons({ lucideEye, lucideEyeOff })],
  },
  render: (args) => ({
    props: args,
    template:
      '<div class="w-full max-w-md p-4"><app-check-list [items]="items" [icon]="icon" [tone]="tone"></app-check-list></div>',
  }),
  argTypes: {
    tone: {
      control: 'select',
      options: ['neutral', 'success', 'warning', 'muted', 'destructive'],
    },
  },
  args: {
    items: statements,
    icon: 'lucideEye',
    tone: 'neutral',
  },
};

export default meta;
/** One check list story. */
type Story = StoryObj<CheckListComponent>;

/** Lines with an eye icon. */
export const Eye: Story = {};

/** Lines with an eye-off icon in a destructive tone. */
export const EyeOff: Story = {
  args: {
    icon: 'lucideEyeOff',
    tone: 'destructive',
  },
};
