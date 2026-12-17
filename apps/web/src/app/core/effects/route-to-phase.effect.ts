import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { createEffect } from '@ngrx/effects';
import { type Selector, Store } from '@ngrx/store';
import { catchError, distinctUntilChanged, EMPTY, from, map, skip, switchMap } from 'rxjs';

/** Everything one transfer slice gives its route effect. */
export interface RouteToPhaseConfig<TStatus, TPhase extends string> {
  /** Reads the current transfer status from the store. */
  readonly selectStatus: Selector<object, TStatus>;
  /** Maps a status to the page that shows it. */
  readonly phaseForStatus: (status: TStatus) => TPhase;
  /** Reads the route that shows a page. */
  readonly routeForPhase: (phase: TPhase) => string;
  /** Route the whole flow lives under, such as '/send'. */
  readonly flowRoot: string;
}

/**
 * Reads the URL the router is showing or navigating to.
 * @param router Router whose target URL is read.
 * @returns Serialized target URL of the current navigation, or the current URL.
 */
const targetUrlOf = (router: Router): string => {
  const navigation = router.currentNavigation();
  return navigation === null
    ? router.url
    : router.serializeUrl(navigation.finalUrl ?? navigation.extractedUrl);
};

/**
 * Tells whether a URL belongs to a flow.
 * @param flowRoot Route the flow lives under.
 * @param url URL to check.
 * @returns Whether the URL is the flow root or a path under it.
 */
const isInFlow = (flowRoot: string, url: string): boolean =>
  url === flowRoot || url.startsWith(`${flowRoot}/`);

/**
 * Tells whether the router should move to a phase route.
 * @param flowRoot Route the flow lives under.
 * @param target Route that shows the next phase.
 * @param shown URL the router is showing or heading to.
 * @returns Whether the target is inside the flow and differs from the shown URL.
 */
const shouldNavigate = (flowRoot: string, target: string, shown: string): boolean =>
  isInFlow(flowRoot, shown) && shown !== target;

/**
 * Builds the effect that follows status changes with navigation.
 * @param config Slice-specific status, phase, route and flow wiring.
 * @returns Functional effect that navigates on phase changes without dispatching.
 */
export const createRouteToPhaseEffect = <TStatus, TPhase extends string>(
  config: RouteToPhaseConfig<TStatus, TPhase>,
) =>
  createEffect(
    (store = inject(Store), router = inject(Router)) =>
      store.select(config.selectStatus).pipe(
        map(config.phaseForStatus),
        distinctUntilChanged(),
        skip(1),
        switchMap((phase) => {
          const url = config.routeForPhase(phase);
          return shouldNavigate(config.flowRoot, url, targetUrlOf(router))
            ? from(router.navigateByUrl(url)).pipe(catchError(() => EMPTY))
            : EMPTY;
        }),
      ),
    { functional: true, dispatch: false },
  );
