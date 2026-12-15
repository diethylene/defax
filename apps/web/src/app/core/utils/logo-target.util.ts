import type { LogoTarget } from '../interfaces/logo-target.interface';
import type { Flow } from '../types/flow.type';
import { flowFromUrl } from './flow-from-url.util';

/** Target the logo opens from each flow: always the other one. */
const TARGET_BY_FLOW = {
  send: { route: '/receive', label: 'Switch to Receive' },
  receive: { route: '/send', label: 'Switch to Send' },
} as const satisfies Record<Flow, LogoTarget>;

/** Flow the logo treats as current when the URL names none, so the logo points at send. */
const FALLBACK_FLOW: Flow = 'receive';

/**
 * Picks where the logo links from the current page.
 * @param url Current router URL, undefined before the first navigation.
 * @returns The opposite flow's target; /send outside the send flow.
 */
export const logoTarget = (url: string | undefined): LogoTarget =>
  TARGET_BY_FLOW[flowFromUrl(url) ?? FALLBACK_FLOW];
