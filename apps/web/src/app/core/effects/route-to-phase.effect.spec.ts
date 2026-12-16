import { TestBed } from '@angular/core/testing';
import { Router, UrlTree } from '@angular/router';
import { Store } from '@ngrx/store';
import { Subject } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { createRouteToPhaseEffect } from './route-to-phase.effect';

/** Status the route effect follows in these tests. */
type TestStatus = { readonly _tag: 'Running' } | { readonly _tag: 'Idle' };

/** Page a test status can show. */
type TestPhase = 'running' | 'idle';

/** Page each test status shows. */
const phaseForStatus = {
  Running: 'running',
  Idle: 'idle',
} as const satisfies Record<TestStatus['_tag'], TestPhase>;

/** Route that shows each test phase. */
const routeForPhase = {
  running: '/send/code',
  idle: '/send',
} as const satisfies Record<TestPhase, string>;

/** Selector the fake store ignores in these tests. */
const selectStatus = (): TestStatus => ({ _tag: 'Idle' });

/**
 * Builds the router slice the route effect reads.
 * @param url Url the router reports as current.
 * @param target Url the in-flight navigation is heading to.
 * @returns Fake router with a navigation spy.
 */
const fakeRouter = (url: string, target: string) => {
  const navigateByUrl = vi.fn(() => Promise.resolve(true));
  return {
    url,
    currentNavigation: () => ({ finalUrl: new UrlTree(), extractedUrl: new UrlTree() }),
    serializeUrl: () => target,
    navigateByUrl,
  };
};

describe('createRouteToPhaseEffect', () => {
  describe('regressions', () => {
    it('does not navigate back into the flow when a navigation leaves it', () => {
      const status$ = new Subject<TestStatus>();
      const router = fakeRouter('/send/code', '/receive');
      TestBed.configureTestingModule({
        providers: [
          { provide: Store, useValue: { select: () => status$ } },
          { provide: Router, useValue: router },
        ],
      });
      TestBed.runInInjectionContext(
        createRouteToPhaseEffect<TestStatus, TestPhase>({
          selectStatus,
          phaseForStatus: (status) => phaseForStatus[status._tag],
          routeForPhase: (phase) => routeForPhase[phase],
          flowRoot: '/send',
        }),
      ).subscribe();

      status$.next({ _tag: 'Running' });
      status$.next({ _tag: 'Idle' });

      expect(router.navigateByUrl).not.toHaveBeenCalled();
      status$.complete();
    });
  });
});
