import type { Meta, StoryObj } from '@storybook/angular-vite';
import type { KeyValueItem } from './key-value-item.interface';
import { KeyValueListComponent } from './key-value-list.component';

/** Session rows shown by default. */
const sessionItems: KeyValueItem[] = [
  { label: 'Status', value: 'Standby' },
  { label: 'Method', value: 'Direct' },
  { label: 'Encryption', value: 'X25519' },
];

/** Verify rows in the grid layout. */
const receiveItems: KeyValueItem[] = [
  { label: 'Sender', value: 'Browser on macOS' },
  { label: 'File', value: 'holiday-photos.zip' },
  { label: 'Size', value: '48.2 MB' },
  { label: 'Type', value: 'application/zip' },
];

/** Receipt rows in the leaders layout. */
const receiptItems: KeyValueItem[] = [
  { label: 'File', value: 'holiday-photos.zip' },
  { label: 'Size', value: '48.2 MB' },
  { label: 'From', value: 'Browser on macOS' },
  { label: 'Duration', value: '12.4 s' },
  { label: 'Average Speed', value: '3.9 MB/s' },
  { label: 'Route', value: 'Direct' },
  { label: 'Chunks', value: '4 of 4' },
];

/** Toned rows showing every semantic tone. */
const tonedItems: KeyValueItem[] = [
  { label: 'Status', value: 'Waiting for Peer', tone: 'warning' },
  { label: 'Stream', value: 'Streaming', tone: 'success' },
  { label: 'Fallback', value: 'Standby', tone: 'muted' },
  { label: 'Checksum', value: 'Mismatch', tone: 'destructive' },
];

/** Rows with confirmation checks. */
const checkedItems: KeyValueItem[] = [
  { label: 'Peer', value: 'Available', check: true },
  { label: 'Direct path', value: 'Ready', check: true },
  { label: 'Relay', value: 'Not needed' },
];

/** Key-value rows in their layouts and states. */
const meta: Meta<KeyValueListComponent> = {
  title: 'Redesign/KeyValueList',
  component: KeyValueListComponent,
  tags: ['autodocs'],
  render: (args) => ({
    props: args,
    template:
      '<div class="w-full max-w-md p-4"><app-key-value-list [items]="items" [layout]="layout" [stagger]="stagger"></app-key-value-list></div>',
  }),
  argTypes: {
    layout: {
      control: 'select',
      options: ['justified', 'grid', 'leaders'],
    },
  },
  args: {
    items: sessionItems,
    layout: 'justified',
    stagger: false,
  },
};

export default meta;
/** One key-value list story. */
type Story = StoryObj<KeyValueListComponent>;

/** Justified rows. */
export const Justified: Story = {};

/** Fixed label column rows. */
export const Grid: Story = {
  args: { items: receiveItems, layout: 'grid' },
};

/** Receipt rows with dotted leaders. */
export const Leaders: Story = {
  args: { items: receiptItems, layout: 'leaders' },
};

/** Values coloured by semantic tone. */
export const TonedValues: Story = {
  args: { items: tonedItems },
};

/** Values followed by a green check. */
export const Checks: Story = {
  args: { items: checkedItems },
};

/** Rows appearing one after another. */
export const Stagger: Story = {
  args: { items: receiptItems, layout: 'leaders', stagger: true },
};
