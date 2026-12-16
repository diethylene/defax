import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { HlmBadge } from '@spartan-ng/helm/badge';
import type { StatusTone } from '../../../types/status-tone.type';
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
  template: `
    <span
      hlmBadge
      variant="outline"
      [attr.data-tone]="tone()"
      [class.gap-1.5]="dot()"
      class="data-[tone=success]:border-success/40 data-[tone=success]:bg-success/10 data-[tone=success]:text-success data-[tone=warning]:border-warning/40 data-[tone=warning]:bg-warning/10 data-[tone=warning]:text-warning data-[tone=destructive]:border-destructive/40 data-[tone=destructive]:bg-destructive/10 data-[tone=destructive]:text-destructive data-[tone=muted]:text-muted-foreground"
    >
      @if (dot()) {
        <app-status-dot [tone]="dotTone()" [pulse]="pulse()" />
      }
      <ng-content />
    </span>
  `,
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
