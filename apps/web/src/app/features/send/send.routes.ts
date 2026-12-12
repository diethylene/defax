import type { Routes } from '@angular/router';
import { sendCanActivate, sendCanDeactivate } from './send.guard';

/** Child routes of /send, one lazily loaded component per step. */
export const sendRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./features/send-idle/send-idle.component').then((m) => m.SendIdleComponent),
    canActivate: [sendCanActivate],
    canDeactivate: [sendCanDeactivate],
  },
  {
    path: 'code',
    loadComponent: () =>
      import('./features/send-code/send-code.component').then((m) => m.SendCodeComponent),
    canActivate: [sendCanActivate],
    canDeactivate: [sendCanDeactivate],
  },
  {
    path: 'approve',
    loadComponent: () =>
      import('./features/send-approve/send-approve.component').then((m) => m.SendApproveComponent),
    canActivate: [sendCanActivate],
    canDeactivate: [sendCanDeactivate],
  },
  {
    path: 'transfer',
    loadComponent: () =>
      import('./features/sender-transfer/sender-transfer.component').then(
        (m) => m.SenderTransferComponent,
      ),
    canActivate: [sendCanActivate],
    canDeactivate: [sendCanDeactivate],
  },
  {
    path: 'complete',
    loadComponent: () =>
      import('./features/send-complete/send-complete.component').then(
        (m) => m.SendCompleteComponent,
      ),
    canActivate: [sendCanActivate],
    canDeactivate: [sendCanDeactivate],
  },
  {
    path: 'failed',
    loadComponent: () =>
      import('./features/send-failed/send-failed.component').then((m) => m.SendFailedComponent),
    canActivate: [sendCanActivate],
    canDeactivate: [sendCanDeactivate],
  },
];
