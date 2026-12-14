import type { Decorator, Meta, StoryObj } from '@storybook/angular-vite';
import { MAC_PLATFORM } from '../../../services/mac-platform.token';
import { ShortcutKbdComponent } from './shortcut-kbd.component';

/**
 * Overrides the platform token for a story.
 * @param mac Whether the story should behave as macOS.
 * @returns Story decorator that provides the platform value.
 */
const withMacPlatform =
  (mac: boolean): Decorator =>
  (story) => ({
    ...story(),
    applicationConfig: {
      providers: [{ provide: MAC_PLATFORM, useValue: mac }],
    },
  });

/** Shortcut key caps on each platform. */
const meta: Meta<ShortcutKbdComponent> = {
  title: 'Redesign/ShortcutKbd',
  component: ShortcutKbdComponent,
  tags: ['autodocs'],
  render: (args) => ({
    props: args,
    template:
      '<div class="flex items-center p-4"><app-shortcut-kbd [keys]="keys"></app-shortcut-kbd></div>',
  }),
  args: {
    keys: ['Mod', 'O'],
  },
};

export default meta;
/** One shortcut story. */
type Story = StoryObj<ShortcutKbdComponent>;

/** Mod+O on macOS. */
export const MacModO: Story = {
  decorators: [withMacPlatform(true)],
};

/** Mod+O on other platforms. */
export const OtherPlatformModO: Story = {
  decorators: [withMacPlatform(false)],
};

/** Escape key. */
export const Escape: Story = {
  args: { keys: ['Esc'] },
};

/** Enter key. */
export const Enter: Story = {
  args: { keys: ['Enter'] },
};
