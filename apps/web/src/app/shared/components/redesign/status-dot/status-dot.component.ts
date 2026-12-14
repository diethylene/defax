import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { StatusTone } from '../../../types/status-tone.type';

/** Tailwind background classes per status tone. */
const TONE_BACKGROUNDS = {
  success: 'bg-success',
  warning: 'bg-warning',
  muted: 'bg-muted-foreground',
  destructive: 'bg-destructive',
} satisfies Record<StatusTone, string>;

/** Small coloured status dot with an optional pulsing ring. */
@Component({
  selector: 'app-status-dot',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'relative inline-flex size-2 shrink-0',
    '[attr.aria-hidden]': 'ariaHidden()',
    '[attr.aria-label]': 'label() ?? null',
    '[attr.role]': 'role()',
  },
  template: `
    @if (pulse()) {
      <span [class]="pulseClasses()"></span>
    }
    <span [class]="dotClasses()"></span>
  `,
})
export class StatusDotComponent {
  /** Semantic tone colouring the dot. */
  readonly tone = input<StatusTone>('muted');
  /** Whether the dot shows a pulsing ring. */
  readonly pulse = input(false);
  /** Accessible label; the dot hides from assistive technology when absent. */
  readonly label = input<string>();

  /** Hidden state for a decorative dot without a label. */
  protected readonly ariaHidden = computed(() => (this.label() === undefined ? 'true' : null));
  /** Accessible role for a labelled dot. */
  protected readonly role = computed(() => (this.label() === undefined ? null : 'img'));
  /** Classes for the solid dot. */
  protected readonly dotClasses = computed(
    () => `relative size-2 rounded-full ${TONE_BACKGROUNDS[this.tone()]}`,
  );
  /** Classes for the pulsing ring, which stays still under reduced motion. */
  protected readonly pulseClasses = computed(
    () =>
      `absolute inset-0 rounded-full opacity-75 motion-safe:animate-ping ${TONE_BACKGROUNDS[this.tone()]}`,
  );
}
