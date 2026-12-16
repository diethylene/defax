/** Delay between staggered rows in milliseconds. */
const STAGGER_MS = 40;

/**
 * Delay before an item enters at a stagger step.
 * @param stepIndex Zero-based step among the entering items.
 * @returns Delay in milliseconds.
 */
export const staggerDelayMs = (stepIndex: number): number => stepIndex * STAGGER_MS;
