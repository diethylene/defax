import type { Flow } from '../types/flow.type';

/** Every flow, matched against a URL's first path segment. */
const FLOWS = ['send', 'receive'] as const satisfies readonly Flow[];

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
 * Reads the flow a router URL belongs to.
 * @param url Router URL, undefined before the first navigation.
 * @returns The flow named by the URL's first path segment, or undefined when it names none.
 */
export const flowFromUrl = (url: string | undefined): Flow | undefined => flowOf(firstSegment(url));
