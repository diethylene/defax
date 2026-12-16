import type { SessionStatusView } from '@web/core/interfaces/session-status-view.interface';
import type { KeyValueItem } from '@web/shared/components/redesign/key-value-list/key-value-item.interface';
import type { StatusTone } from '@web/shared/types/status-tone.type';

/** Dot tone keyed by whether the flow is live. */
const LIVE_TONES = {
  true: 'success',
  false: 'muted',
} as const satisfies Record<`${boolean}`, StatusTone>;

/**
 * Builds the session bar status from the State row, live flag and Idle tone override.
 * @param state State row of the flow, carrying its label and tone.
 * @param live Whether a transfer is in progress.
 * @param idleTone Tone the Preflight badge gives the dot at Idle, if any.
 * @returns Status label, dot tone and pulse flag for the session bar.
 */
export const sessionStatus = (
  state: KeyValueItem,
  live: boolean,
  idleTone?: StatusTone,
): SessionStatusView => ({
  label: state.value,
  tone: idleTone ?? state.tone ?? LIVE_TONES[`${live}`],
  pulse: live,
});
