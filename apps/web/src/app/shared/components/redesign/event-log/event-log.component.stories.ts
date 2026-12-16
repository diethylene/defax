import type { Meta, StoryObj } from '@storybook/angular-vite';
import { EventLogComponent } from './event-log.component';
import type { LogEntry } from './log-entry.interface';

/** Entries covering every dot tone. */
const mixedEntries: LogEntry[] = [
  { id: 'read', time: '14:10:14.882', text: 'File Read · 48.2 MB', tone: 'muted' },
  { id: 'keys', time: '14:10:14.949', text: 'Handshake Complete', tone: 'success' },
  { id: 'peer', time: '14:10:15.142', text: 'Waiting for Peer', tone: 'warning' },
  { id: 'retry', time: '14:10:15.301', text: 'Chunk Failed · Retrying', tone: 'destructive' },
];

/** A long log that overflows the usual card height. */
const longEntries: LogEntry[] = [
  { id: '1', time: '14:10:14.882', text: 'File Read · 48.2 MB', tone: 'muted' },
  { id: '2', time: '14:10:14.901', text: 'Making Fingerprint (SHA-256)', tone: 'muted' },
  { id: '3', time: '14:10:14.949', text: 'Handshake Complete', tone: 'success' },
  { id: '4', time: '14:10:15.142', text: 'Waiting for Peer', tone: 'warning' },
  { id: '5', time: '14:10:15.210', text: 'Offer Sent', tone: 'muted' },
  { id: '6', time: '14:10:15.360', text: 'Answer Received', tone: 'success' },
  { id: '7', time: '14:10:15.512', text: 'Streaming · 12.1 MB', tone: 'success' },
  { id: '8', time: '14:10:15.690', text: 'Streaming · 31.4 MB', tone: 'success' },
  { id: '9', time: '14:10:15.801', text: 'Retransmitting Chunk 18', tone: 'warning' },
  { id: '10', time: '14:10:15.944', text: 'Chunk 18 Failed', tone: 'destructive' },
  { id: '11', time: '14:10:16.010', text: 'Streaming · 47.9 MB', tone: 'success' },
  { id: '12', time: '14:10:16.120', text: 'Transfer Complete', tone: 'success' },
];

/** Timestamped event rows in their states. */
const meta: Meta<EventLogComponent> = {
  title: 'Redesign/EventLog',
  component: EventLogComponent,
  tags: ['autodocs'],
  render: (args) => ({
    props: args,
    template:
      '<div class="w-full max-w-md p-4"><app-event-log [entries]="entries" [label]="label" [stagger]="stagger"></app-event-log></div>',
  }),
  args: {
    entries: mixedEntries,
    label: 'Event log',
    stagger: false,
  },
};

export default meta;
/** One event log story. */
type Story = StoryObj<EventLogComponent>;

/** Rows with mixed tones. */
export const MixedTones: Story = {};

/** Empty log. */
export const Empty: Story = {
  args: { entries: [] },
};

/** Long log with many rows. */
export const Long: Story = {
  args: { entries: longEntries },
};

/** Rows entering one after another. */
export const Stagger: Story = {
  args: { stagger: true },
};
