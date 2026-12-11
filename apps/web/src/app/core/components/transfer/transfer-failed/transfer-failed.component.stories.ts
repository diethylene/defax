import type { Meta, StoryObj } from '@storybook/angular-vite';
import { receiveErrorCopy } from '@web/store/receive/receive.selectors';
import { sendErrorCopy } from '@web/store/send/send.selectors';
import { TransferFailedComponent } from './transfer-failed.component';

/** Failure screen for each direction of transfer. */
const meta: Meta<TransferFailedComponent> = {
  title: 'Core/TransferFailed',
  component: TransferFailedComponent,
  render: (args) => ({
    props: args,
    template: '<app-transfer-failed [mode]="mode" [error]="error" />',
  }),
  args: {
    mode: 'send',
    error: sendErrorCopy['verification-failed'],
  },
};

export default meta;
/** One failure screen story. */
type Story = StoryObj<TransferFailedComponent>;

/** A send that stopped at verification. */
export const Send: Story = {};

/** A receive that stopped at verification. */
export const Receive: Story = {
  args: { mode: 'receive', error: receiveErrorCopy['verification-failed'] },
};

/** The longest detail the screen has to wrap. */
export const LongestDetail: Story = {
  args: { mode: 'receive', error: receiveErrorCopy['missing-metadata'] },
};
