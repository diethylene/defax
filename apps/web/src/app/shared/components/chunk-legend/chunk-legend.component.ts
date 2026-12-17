import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { ToneBadgeComponent } from '../tone-badge/tone-badge.component';

/** Legend of chunk map states shown as tone badges. */
@Component({
  selector: 'app-chunk-legend',
  imports: [ToneBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './chunk-legend.component.html',
})
export class ChunkLegendComponent {
  /** Whether the failed badge is shown. */
  readonly failed = input(false);
}
