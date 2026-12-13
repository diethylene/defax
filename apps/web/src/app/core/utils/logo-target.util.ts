import type { LogoTarget } from '../interfaces/logo-target.interface';
import type { Flow } from '../types/flow.type';

/** Every flow, matched against a URL's first path segment. */
const FLOWS = ['send', 'receive'] as const satisfies readonly Flow[];

/** Target the logo opens from each flow: always the other one. */
const TARGET_BY_FLOW = {
  send: { route: '/receive', label: 'Switch to Receive' },
  receive: { route: '/send', label: 'Switch to Send' },
} as const satisfies Record<Flow, LogoTarget>;

/** Flow the logo treats as current when the URL names none, so the logo points at send. */
const FALLBACK_FLOW: Flow = 'receive';

/**
 * Reads the first path segment of a URL.
 * @param url Router URL, undefined before the first navigation.
 * @returns The segment after the leading slash, without query or fragment.
 */
const firstSegment = (url: string | undefined): string => {
  const [path = ''] = (url ?? '').split(/[?#]/);
  const [segment = ''] = path.split('/').slice(1);
  return segment;
};

/**
 * Reads the flow a first path segment names.
 * @param segment First path segment of the URL.
 * @returns The flow, or undefined when the segment names none.
 */
const flowOf = (segment: string): Flow | undefined => FLOWS.find((flow) => flow === segment);

/**
 * Picks where the logo links from the current page.
 * @param url Current router URL, undefined before the first navigation.
 * @returns The opposite flow's target; /send outside the send flow.
 */
export const logoTarget = (url: string | undefined): LogoTarget =>
  TARGET_BY_FLOW[flowOf(firstSegment(url)) ?? FALLBACK_FLOW];
