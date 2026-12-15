import type { Routes } from '@angular/router';

/** Application routes with the send and receive flows inside the frame and help outside it. */
export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./core/components/app-frame/app-frame.component').then((m) => m.AppFrameComponent),
    children: [
      { path: '', redirectTo: 'send', pathMatch: 'full' },
      {
        path: 'send',
        loadChildren: () => import('./features/send/send.routes').then((m) => m.sendRoutes),
      },
      {
        path: 'receive',
        loadChildren: () =>
          import('./features/receive/receive.routes').then((m) => m.receiveRoutes),
      },
    ],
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
