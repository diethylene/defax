import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { HlmBadge } from '@spartan-ng/helm/badge';
import type { StatusTone } from '../../types/status-tone.type';
import { StatusDotComponent } from '../status-dot/status-dot.component';

/** Badge tone, including the neutral default. */
type BadgeTone = StatusTone | 'neutral';

/** Status dot tone per badge tone. */
const DOT_TONES = {
  neutral: 'muted',
  success: 'success',
  warning: 'warning',
  muted: 'muted',
  destructive: 'destructive',
} satisfies Record<BadgeTone, StatusTone>;

/** Outline badge coloured by tone with an optional leading status dot. */
@Component({
  selector: 'app-tone-badge',
  imports: [HlmBadge, StatusDotComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './tone-badge.component.html',
})
export class ToneBadgeComponent {
  /** Semantic tone of the badge. */
  readonly tone = input<BadgeTone>('neutral');
  /** Whether a status dot leads the content. */
  readonly dot = input(false);
  /** Whether the leading status dot pulses. */
  readonly pulse = input(false);

  /** Tone passed to the leading status dot. */
  protected readonly dotTone = computed(() => DOT_TONES[this.tone()]);
}
