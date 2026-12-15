import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { HlmCard } from '@spartan-ng/helm/card';

/** Compact tile showing a label, a mono value, and projected supporting content. */
@Component({
  selector: 'app-stat-tile',
  imports: [HlmCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div hlmCard class="h-full gap-1 p-4">
      <span class="text-xs text-muted-foreground">{{ label() }}</span>
      <span class="font-mono text-2xl font-semibold tabular-nums text-foreground">{{ value() }}</span>
      <ng-content />
    </div>
  `,
})
export class StatTileComponent {
  /** Tile label. */
  readonly label = input.required<string>();
  /** Main value shown in mono. */
  readonly value = input.required<string>();
}
