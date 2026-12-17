import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { ToneBadgeComponent } from '../tone-badge/tone-badge.component';

/** Legend of chunk map states shown as tone badges. */
@Component({
  selector: 'app-chunk-legend',
  imports: [ToneBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-wrap items-center gap-1.5">
      <app-tone-badge tone="neutral" [dot]="true">Acked</app-tone-badge>
      <app-tone-badge tone="warning" [dot]="true">In Flight</app-tone-badge>
      <app-tone-badge tone="muted" [dot]="true">Queued</app-tone-badge>
      @if (failed()) {
        <app-tone-badge tone="destructive" [dot]="true">Failed</app-tone-badge>
      }
    </div>
  `,
})
export class ChunkLegendComponent {
  /** Whether the failed badge is shown. */
  readonly failed = input(false);
}
