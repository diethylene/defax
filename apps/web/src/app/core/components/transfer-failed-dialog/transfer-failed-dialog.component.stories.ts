import type { Meta, StoryObj } from '@storybook/angular-vite';
import { receiveErrorCopy } from '@web/store/receive/receive.selectors';
import { sendErrorCopy } from '@web/store/send/send.selectors';
import { TransferFailedDialogComponent } from './transfer-failed-dialog.component';

/** Blocking failure dialog for each direction of transfer. */
const meta: Meta<TransferFailedDialogComponent> = {
  title: 'Core/TransferFailedDialog',
  component: TransferFailedDialogComponent,
  render: (args) => ({
    props: args,
    template: '<app-transfer-failed-dialog [mode]="mode" [error]="error" />',
  }),
  args: {
    mode: 'send',
    error: sendErrorCopy['verification-failed'],
  },
};

export default meta;
/** One failure dialog story. */
type Story = StoryObj<TransferFailedDialogComponent>;

/** A send that stopped at verification. */
export const Send: Story = {};

/** A receive that stopped at verification. */
export const Receive: Story = {
  args: { mode: 'receive', error: receiveErrorCopy['verification-failed'] },
};
