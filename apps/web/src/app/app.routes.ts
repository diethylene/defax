import type { Routes } from '@angular/router';

/** Application routes for the send, receive and help pages. */
export const routes: Routes = [
  { path: '', redirectTo: 'send', pathMatch: 'full' },
  {
    path: 'send',
    loadComponent: () =>
      import('./features/send/send-layout.component').then((m) => m.SendLayoutComponent),
    loadChildren: () => import('./features/send/send.routes').then((m) => m.sendRoutes),
  },
  {
    path: 'receive',
    loadComponent: () =>
      import('./features/receive/receive-layout.component').then((m) => m.ReceiveLayoutComponent),
    loadChildren: () => import('./features/receive/receive.routes').then((m) => m.receiveRoutes),
  },
  {
    path: 'help',
    loadComponent: () => import('./features/help/help.component').then((m) => m.HelpComponent),
  },
  {
    path: 'relay-help',
    loadComponent: () =>
      import('./features/relay-help/relay-help.component').then((m) => m.RelayHelpComponent),
  },
];
