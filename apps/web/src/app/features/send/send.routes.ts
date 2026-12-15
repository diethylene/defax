import type { Routes } from '@angular/router';
import { provideEffects } from '@ngrx/effects';
import { provideState } from '@ngrx/store';
import { sendEffects } from '@web/store/send/send.effects';
import { sendFeature } from '@web/store/send/send.reducer';
import { sendCanActivate, sendCanDeactivate } from './send.guard';

/** The send flow: its layout, store slice and effects, and one lazily loaded component per step. */
export const sendRoutes: Routes = [
  {
    path: '',
    providers: [provideState(sendFeature), provideEffects(sendEffects)],
    children: [
      {
        path: '',
        loadComponent: () => import('./send-layout.component').then((m) => m.SendLayoutComponent),
        children: [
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
              import('./features/send-approve/send-approve.component').then(
                (m) => m.SendApproveComponent,
              ),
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
              import('./features/send-failed/send-failed.component').then(
                (m) => m.SendFailedComponent,
              ),
            canActivate: [sendCanActivate],
            canDeactivate: [sendCanDeactivate],
          },
        ],
      },
      {
        path: '',
        outlet: 'side',
        loadComponent: () => import('./send-side.component').then((m) => m.SendSideComponent),
      },
    ],
  },
];
