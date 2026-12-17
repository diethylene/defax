import type { PreflightView } from '@web/core/interfaces/preflight-view.interface';
import type { StatusTone } from '@web/shared/types/status-tone.type';

/** Ordered rules whose first match gives the Preflight badge tone. */
const PREFLIGHT_TONE_RULES = [
  {
    matches: (view: PreflightView): boolean => view.rows.some((row) => row.tone === 'destructive'),
    tone: 'destructive',
  },
  {
    matches: (view: PreflightView): boolean => view.rows.some((row) => row.tone === 'warning'),
    tone: 'warning',
  },
  {
    matches: (view: PreflightView): boolean => view.passed === view.total,
    tone: 'success',
  },
] as const satisfies readonly {
  readonly matches: (view: PreflightView) => boolean;
  readonly tone: StatusTone;
}[];

/**
 * Picks the Preflight badge tone from its rows and pass count.
 * @param view Preflight rows and pass counts.
 * @returns Destructive on a failed row, warning on a cautioned row, success when all pass, else muted.
 */
export const preflightTone = (view: PreflightView): StatusTone =>
  PREFLIGHT_TONE_RULES.find((rule) => rule.matches(view))?.tone ?? 'muted';
