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
import { liveRoute$, recheck$, startCheck$ } from './store/connectivity/connectivity.effects';
import { connectivityFeature } from './store/connectivity/connectivity.reducer';
import {
  closeRoom$ as closeReceiveRoom$,
  connectionLost$ as connectionLostReceive$,
  connect$ as connectReceive$,
  disconnect$ as disconnectReceive$,
  fileHash$ as fileHashReceive$,
  peerDisconnected$ as peerDisconnectedReceive$,
  routeToPhase$ as routeToReceivePhase$,
  startTransfer$ as startReceiveTransfer$,
} from './store/receive/receive.effects';
import { receiveFeature } from './store/receive/receive.reducer';
import { sendEffects } from './store/send/send.effects';
import { sendFeature } from './store/send/send.reducer';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(),
    provideAnimationsAsync(),
    provideStore({
      applicationConfig: applicationConfigFeature.reducer,
      connectivity: connectivityFeature.reducer,
      send: sendFeature.reducer,
      receive: receiveFeature.reducer,
      router: routerReducer,
    }),
    provideEffects(
      { applyThemeMode$, persistThemeMode$, transitionThemeMode$ },
      { startCheck$, recheck$, liveRoute$ },
      sendEffects,
      {
        routeToPhase: routeToReceivePhase$,
        connect: connectReceive$,
        closeRoom: closeReceiveRoom$,
        disconnect: disconnectReceive$,
        peerDisconnected: peerDisconnectedReceive$,
        connectionLost: connectionLostReceive$,
        fileHash: fileHashReceive$,
        startTransfer: startReceiveTransfer$,
      },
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
          const clearDirection = (): void => root.removeAttribute('data-nav-direction');
          void transition.finished.then(clearDirection, clearDirection);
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
