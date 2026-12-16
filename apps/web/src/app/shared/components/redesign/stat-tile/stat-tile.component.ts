import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { HlmCard } from '@spartan-ng/helm/card';
import type { StatusTone } from '../../../types/status-tone.type';
import { StatusDotComponent } from '../status-dot/status-dot.component';

/** Compact tile showing a label, a mono value, and projected supporting content. */
@Component({
  selector: 'app-stat-tile',
  imports: [HlmCard, StatusDotComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block h-full' },
  template: `
    <div class="h-full">
      <div
        hlmCard
        class="h-full gap-0.5 rounded-[10px] p-3 sm:gap-1 sm:rounded-[14px] sm:p-3.5"
      >
        <span class="text-xs text-muted-foreground sm:text-[13px]">{{ label() }}</span>
        <span
          class="inline-flex items-center gap-2 font-mono text-base font-semibold tabular-nums text-foreground sm:text-lg"
        >
          {{ value() }}
          @if (tone(); as dotTone) {
            <app-status-dot [tone]="dotTone" />
          }
        </span>
        <ng-content />
      </div>
    </div>
  `,
})
export class StatTileComponent {
  /** Tile label. */
  readonly label = input.required<string>();
  /** Main value shown in mono. */
  readonly value = input.required<string>();
  /** Optional status tone shown as a dot after the value. */
  readonly tone = input<StatusTone | undefined>(undefined);
}
