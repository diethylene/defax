import { catchError, EMPTY, finalize, from } from 'rxjs';
import type { ThemeMode } from '../../store/application-config/application-config.reducer';

/** Local storage key holding the persisted theme mode, also read by the boot script in public/theme.js. */
const STORAGE_KEY = 'defax-mode';

/**
 * Reads the mode the boot script applied to the document root.
 * @returns Dark when the root carries the dark class, light otherwise.
 */
export const readAppliedMode = (): ThemeMode =>
  document.documentElement.classList.contains('dark') ? 'dark' : 'light';

/**
 * Applies a mode to the document root.
 * @param mode Mode to apply.
 */
export const applyMode = (mode: ThemeMode): void => {
  document.documentElement.classList.toggle('dark', mode === 'dark');
};

/**
 * Applies a mode behind a view transition so the change wipes in.
 * @param mode Mode to apply.
 */
export const transitionMode = (mode: ThemeMode): void => {
  if (!document.startViewTransition) {
    applyMode(mode);
    return;
  }

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    applyMode(mode);
    return;
  }

  const root = document.documentElement;
  root.setAttribute('data-theme-transition', '');
  const transition = document.startViewTransition(() => applyMode(mode));
  const clearFlag = (): void => root.removeAttribute('data-theme-transition');
  from(transition.finished)
    .pipe(
      finalize(clearFlag),
      catchError(() => EMPTY),
    )
    .subscribe();
};

/**
 * Persists a mode for the next visit.
 * @param mode Mode to persist.
 */
export const persistMode = (mode: ThemeMode): void => {
  localStorage.setItem(STORAGE_KEY, mode);
};
