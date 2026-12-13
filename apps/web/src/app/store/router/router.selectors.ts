import { getRouterSelectors } from '@ngrx/router-store';

/** Router store selectors; only the current URL is used here. */
export const { selectUrl } = getRouterSelectors();
