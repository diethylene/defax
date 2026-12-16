import type { SessionStatusView } from '@web/core/interfaces/session-status-view.interface';
import type { KeyValueItem } from '@web/shared/components/redesign/key-value-list/key-value-item.interface';
import type { StatusTone } from '@web/shared/types/status-tone.type';

/** Dot tone keyed by whether the flow is live. */
const LIVE_TONES = {
  true: 'success',
  false: 'muted',
} as const satisfies Record<`${boolean}`, StatusTone>;

/**
 * Builds the session bar status from the State row and live flag.
 * @param state State row of the flow, carrying its label and tone.
 * @param live Whether a transfer is in progress.
 * @returns Status label, dot tone and pulse flag for the session bar.
 */
export const sessionStatus = (state: KeyValueItem, live: boolean): SessionStatusView => ({
  label: state.value,
  tone: state.tone ?? LIVE_TONES[`${live}`],
  pulse: live,
});
