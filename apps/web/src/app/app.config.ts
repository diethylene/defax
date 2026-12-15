import { Directionality } from '@angular/cdk/bidi';
import { DOCUMENT } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import {
  APP_INITIALIZER,
  type ApplicationConfig,
  inject,
  isDevMode,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import {
  type ActivatedRouteSnapshot,
  PreloadAllModules,
  provideRouter,
  withPreloading,
  withViewTransitions,
} from '@angular/router';
import { provideEffects } from '@ngrx/effects';
import { provideRouterStore, routerReducer } from '@ngrx/router-store';
import { provideStore, Store } from '@ngrx/store';
import { provideSpartanHlm } from '@spartan-ng/helm/utils';
import { routes } from './app.routes';
import { BroadcastChannelTransport } from './core/services/broadcast-channel-transport.service';
import { ServerTransport } from './core/services/server-transport.service';
import { SignalTransport } from './core/services/signal-transport.service';
import { WEB_SOCKET_CONSTRUCTOR } from './core/services/web-socket-constructor.token';
import { flowFromUrl } from './core/utils/flow-from-url.util';
import { navDirection } from './core/utils/navigation-direction.util';
import { readAppliedMode } from './core/utils/theme-preference.util';
import { provideMaskedUrls } from './shared/services/masking-location-strategy.service';
import { ApplicationConfigActions } from './store/application-config/application-config.actions';
import {
  applyThemeMode$,
  persistThemeMode$,
  transitionThemeMode$,
} from './store/application-config/application-config.effects';
import { applicationConfigFeature } from './store/application-config/application-config.reducer';
import { ConnectivityActions } from './store/connectivity/connectivity.actions';
import {
  liveRoute$,
  measureSignaling$,
  recheck$,
  startCheck$,
} from './store/connectivity/connectivity.effects';
import { connectivityFeature } from './store/connectivity/connectivity.reducer';
import {
  clearLogOnFlowSwitch$,
  logKeysDerived$,
  logReceiveActions$,
  logSendActions$,
  logSignalMessages$,
} from './store/session-log/session-log.effects';
import { sessionLogFeature } from './store/session-log/session-log.reducer';
import { linkStats$ } from './store/transfer-metrics/transfer-metrics.effects';
import { transferMetricsFeature } from './store/transfer-metrics/transfer-metrics.reducer';

/**
 * Collects the URL segment paths along a snapshot's first-child chain.
 * @param snapshot Snapshot to walk.
 * @returns Segment paths from the snapshot down to its leaf.
 */
const leafSegments = (snapshot: ActivatedRouteSnapshot): readonly string[] => [
  ...snapshot.url.map((segment) => segment.path),
  ...(snapshot.firstChild ? leafSegments(snapshot.firstChild) : []),
];

/**
 * Builds the URL path a route snapshot subtree points at.
 * @param snapshot Root snapshot whose first-child chain is read.
 * @returns Leading-slash path joined from the segments along that chain.
 */
const snapshotPath = (snapshot: ActivatedRouteSnapshot): string =>
  `/${leafSegments(snapshot).join('/')}`;

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(),
    provideAnimationsAsync(),
    provideStore({
      applicationConfig: applicationConfigFeature.reducer,
      connectivity: connectivityFeature.reducer,
      router: routerReducer,
      sessionLog: sessionLogFeature.reducer,
      transferMetrics: transferMetricsFeature.reducer,
    }),
    provideEffects(
      { applyThemeMode$, persistThemeMode$, transitionThemeMode$ },
      { startCheck$, recheck$, liveRoute$, measureSignaling$ },
      {
        logSendActions$,
        logReceiveActions$,
        logSignalMessages$,
        logKeysDerived$,
        clearLogOnFlowSwitch$,
      },
      { linkStats$ },
    ),
    provideRouter(
      routes,
      withPreloading(PreloadAllModules),
      withViewTransitions({
        skipInitialTransition: true,
        onViewTransitionCreated: ({ from, to, transition }) => {
          const document = inject(DOCUMENT);
          const root = document.documentElement;
          root.setAttribute('data-nav-direction', navDirection(from, to));
          root.toggleAttribute(
            'data-flow-switch',
            flowFromUrl(snapshotPath(from)) !== flowFromUrl(snapshotPath(to)),
          );
          const clearAttributes = (): void => {
            root.removeAttribute('data-nav-direction');
            root.removeAttribute('data-flow-switch');
          };
          void transition.finished.then(clearAttributes, clearAttributes);
        },
      }),
    ),
    provideMaskedUrls('/send', '/receive'),
    provideRouterStore(),
    provideSpartanHlm(),
    {
      provide: SignalTransport,
      useClass: isDevMode() ? BroadcastChannelTransport : ServerTransport,
    },
    { provide: WEB_SOCKET_CONSTRUCTOR, useValue: WebSocket },
    { provide: Directionality, useClass: Directionality },
    {
      provide: APP_INITIALIZER,
      useFactory:
        (store = inject(Store)) =>
        () => {
          store.dispatch(ApplicationConfigActions.setMode({ mode: readAppliedMode() }));
        },
      multi: true,
    },
    {
      provide: APP_INITIALIZER,
      useFactory:
        (store = inject(Store)) =>
        () => {
          store.dispatch(ConnectivityActions.check());
        },
      multi: true,
    },
  ],
};
