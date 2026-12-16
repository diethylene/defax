import type { Meta, StoryObj } from '@storybook/angular-vite';
import { HashBlockComponent } from './hash-block.component';

/** SHA-256 checksum grouped for reading. */
const fullHash = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';

/** Hash block with a full checksum, its pending state, and its copied state. */
const meta: Meta<HashBlockComponent> = {
  title: 'Redesign/HashBlock',
  component: HashBlockComponent,
  tags: ['autodocs'],
  render: (args) => ({
    props: args,
    template:
      '<div class="w-full max-w-xl p-4"><app-hash-block [hash]="hash" [groupSize]="groupSize" [label]="label" [copyLabel]="copyLabel"></app-hash-block></div>',
  }),
  args: {
    hash: fullHash,
    groupSize: 8,
    label: 'File Fingerprint',
    copyLabel: 'Copy fingerprint',
  },
};

export default meta;
/** One hash block story. */
type Story = StoryObj<HashBlockComponent>;

/** Full SHA-256 checksum. */
export const FullSha256: Story = {};

/** Fingerprint not known yet, showing skeleton groups and a disabled copy button. */
export const Pending: Story = {
  args: { hash: undefined },
};

/** Checkmark showing after a successful copy. */
export const Copied: Story = {
  play: ({ canvasElement }) => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: () => Promise.resolve() },
    });
    canvasElement.querySelector('button')?.click();
    // Wait for the clipboard promise and change detection to settle.
    return new Promise<void>((resolve) => {
      setTimeout(resolve, 50);
    });
  },
};
