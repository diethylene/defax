import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { HlmCardImports } from '@spartan-ng/helm/card';
import type { VerifyView } from '@web/core/interfaces/verify-view.interface';
import { HashBlockComponent } from '@web/shared/components/redesign/hash-block/hash-block.component';
import { KeyValueListComponent } from '@web/shared/components/redesign/key-value-list/key-value-list.component';

/** File details card shared by the receive and send verify screens. */
@Component({
  selector: 'app-transfer-details-card',
  imports: [HashBlockComponent, HlmCardImports, KeyValueListComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './transfer-details-card.component.html',
})
export class TransferDetailsCardComponent {
  /** Display data of the verify step. */
  readonly view = input.required<VerifyView>();
}
