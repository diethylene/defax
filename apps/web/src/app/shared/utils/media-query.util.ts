import { DOCUMENT } from '@angular/common';
import { inject, type Signal, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { fromEvent, map } from 'rxjs';

/**
 * Follows a CSS media query in a signal.
 * @param query Media query to follow.
 * @returns Signal that is true while the query matches.
 */
export const mediaQuery = (query: string): Signal<boolean> => {
  const list = inject(DOCUMENT).defaultView?.matchMedia?.(query);
  if (list === undefined) return signal(false);
  return toSignal(
    fromEvent<MediaQueryListEvent>(list, 'change').pipe(map((event) => event.matches)),
    { initialValue: list.matches },
  );
};
