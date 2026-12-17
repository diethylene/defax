import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmProgressImports } from '@spartan-ng/helm/progress';
import type { TransferView } from '@web/core/interfaces/transfer-view.interface';
import { ChunkLegendComponent } from '@web/shared/components/redesign/chunk-legend/chunk-legend.component';
import { ChunkMapComponent } from '@web/shared/components/redesign/chunk-map/chunk-map.component';
import { PageHeadingComponent } from '@web/shared/components/redesign/page-heading/page-heading.component';
import { SparklineComponent } from '@web/shared/components/redesign/sparkline/sparkline.component';
import { StatTileComponent } from '@web/shared/components/redesign/stat-tile/stat-tile.component';
import { formatByteRate } from '@web/shared/utils/format-byte-rate.util';
import { environment } from '../../../../environments/environment';

/** Transfer screen body shared by the sender and receiver flows. */
@Component({
  selector: 'app-transfer-progress',
  imports: [
    ChunkLegendComponent,
    ChunkMapComponent,
    HlmCardImports,
    HlmProgressImports,
    PageHeadingComponent,
    SparklineComponent,
    StatTileComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-4 sm:gap-6' },
  templateUrl: './transfer-progress.component.html',
})
export class TransferProgressComponent {
  /** Display data of the running transfer. */
  readonly view = input.required<TransferView>();
  /** Heading with the verb and file name. */
  protected readonly heading = computed(() => `${this.view().verb} ${this.view().fileName}`);
  /** Desktop chunk summary with its per-cell note. */
  protected readonly desktopSummary = computed(
    () => `${this.view().chunkSummary}${this.view().desktopCellNote}`,
  );
  /** Phone chunk summary with its per-cell note. */
  protected readonly phoneSummary = computed(
    () => `${this.view().chunkSummary}${this.view().phoneCellNote}`,
  );
  /** Milliseconds over which pending chunk fills spread. */
  protected readonly stepWindow = environment.ui.sampleInterval;
  /** Formats a speed sample for the sparkline tooltip. */
  protected readonly formatByteRate = formatByteRate;
}
