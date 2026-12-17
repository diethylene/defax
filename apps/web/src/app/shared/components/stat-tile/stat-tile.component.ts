import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { HlmCard } from '@spartan-ng/helm/card';
import type { StatusTone } from '../../types/status-tone.type';
import { StatusDotComponent } from '../status-dot/status-dot.component';

/** Compact tile showing a label, a mono value, and projected supporting content. */
@Component({
  selector: 'app-stat-tile',
  imports: [HlmCard, StatusDotComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block h-full' },
  templateUrl: './stat-tile.component.html',
})
export class StatTileComponent {
  /** Tile label. */
  readonly label = input.required<string>();
  /** Main value shown in mono. */
  readonly value = input.required<string>();
  /** Optional status tone shown as a dot after the value. */
  readonly tone = input<StatusTone | undefined>(undefined);
}
