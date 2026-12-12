import type { Routes } from '@angular/router';
import { HelpComponent } from './features/help/help.component';
import { ReceiveCompleteComponent } from './features/receive/features/receive-complete/receive-complete.component';
import { ReceiveConfirmComponent } from './features/receive/features/receive-confirm/receive-confirm.component';
import { ReceiveFailedComponent } from './features/receive/features/receive-failed/receive-failed.component';
import { ReceiveIdleComponent } from './features/receive/features/receive-idle/receive-idle.component';
import { ReceiverTransferComponent } from './features/receive/features/receiver-transfer/receiver-transfer.component';
import { receiveCanActivate, receiveCanDeactivate } from './features/receive/receive.guard';
import { ReceiveLayoutComponent } from './features/receive/receive-layout.component';
import { RelayHelpComponent } from './features/relay-help/relay-help.component';
import { SendApproveComponent } from './features/send/features/send-approve/send-approve.component';
import { SendCodeComponent } from './features/send/features/send-code/send-code.component';
import { SendCompleteComponent } from './features/send/features/send-complete/send-complete.component';
import { SendFailedComponent } from './features/send/features/send-failed/send-failed.component';
import { SendIdleComponent } from './features/send/features/send-idle/send-idle.component';
import { SenderTransferComponent } from './features/send/features/sender-transfer/sender-transfer.component';
import { sendCanActivate, sendCanDeactivate } from './features/send/send.guard';
import { SendLayoutComponent } from './features/send/send-layout.component';

/** Application routes for the send, receive and help pages. */
export const routes: Routes = [
  { path: '', redirectTo: 'send', pathMatch: 'full' },
  {
    path: 'send',
    component: SendLayoutComponent,
    children: [
      {
        path: '',
        component: SendIdleComponent,
        canActivate: [sendCanActivate],
        canDeactivate: [sendCanDeactivate],
      },
      {
        path: 'code',
        component: SendCodeComponent,
        canActivate: [sendCanActivate],
        canDeactivate: [sendCanDeactivate],
      },
      {
        path: 'approve',
        component: SendApproveComponent,
        canActivate: [sendCanActivate],
        canDeactivate: [sendCanDeactivate],
      },
      {
        path: 'transfer',
        component: SenderTransferComponent,
        canActivate: [sendCanActivate],
        canDeactivate: [sendCanDeactivate],
      },
      {
        path: 'complete',
        component: SendCompleteComponent,
        canActivate: [sendCanActivate],
        canDeactivate: [sendCanDeactivate],
      },
      {
        path: 'failed',
        component: SendFailedComponent,
        canActivate: [sendCanActivate],
        canDeactivate: [sendCanDeactivate],
      },
    ],
  },
  {
    path: 'receive',
    component: ReceiveLayoutComponent,
    children: [
      {
        path: '',
        component: ReceiveIdleComponent,
        canActivate: [receiveCanActivate],
        canDeactivate: [receiveCanDeactivate],
      },
      {
        path: 'confirm',
        component: ReceiveConfirmComponent,
        canActivate: [receiveCanActivate],
        canDeactivate: [receiveCanDeactivate],
      },
      {
        path: 'transfer',
        component: ReceiverTransferComponent,
        canActivate: [receiveCanActivate],
        canDeactivate: [receiveCanDeactivate],
      },
      {
        path: 'complete',
        component: ReceiveCompleteComponent,
        canActivate: [receiveCanActivate],
        canDeactivate: [receiveCanDeactivate],
      },
      {
        path: 'failed',
        component: ReceiveFailedComponent,
        canActivate: [receiveCanActivate],
        canDeactivate: [receiveCanDeactivate],
      },
    ],
  },
  { path: 'help', component: HelpComponent },
  { path: 'relay-help', component: RelayHelpComponent },
];
