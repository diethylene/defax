import type { Routes } from '@angular/router';
import { receiveCanActivate, receiveCanDeactivate } from './receive.guard';

/** Child routes of /receive, one lazily loaded component per step. */
export const receiveRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./features/receive-idle/receive-idle.component').then((m) => m.ReceiveIdleComponent),
    canActivate: [receiveCanActivate],
    canDeactivate: [receiveCanDeactivate],
  },
  {
    path: 'confirm',
    loadComponent: () =>
      import('./features/receive-confirm/receive-confirm.component').then(
        (m) => m.ReceiveConfirmComponent,
      ),
    canActivate: [receiveCanActivate],
    canDeactivate: [receiveCanDeactivate],
  },
  {
    path: 'transfer',
    loadComponent: () =>
      import('./features/receiver-transfer/receiver-transfer.component').then(
        (m) => m.ReceiverTransferComponent,
      ),
    canActivate: [receiveCanActivate],
    canDeactivate: [receiveCanDeactivate],
  },
  {
    path: 'complete',
    loadComponent: () =>
      import('./features/receive-complete/receive-complete.component').then(
        (m) => m.ReceiveCompleteComponent,
      ),
    canActivate: [receiveCanActivate],
    canDeactivate: [receiveCanDeactivate],
  },
  {
    path: 'failed',
    loadComponent: () =>
      import('./features/receive-failed/receive-failed.component').then(
        (m) => m.ReceiveFailedComponent,
      ),
    canActivate: [receiveCanActivate],
    canDeactivate: [receiveCanDeactivate],
  },
];
