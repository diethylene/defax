import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { TransferProgressComponent } from '@web/core/components/transfer-progress/transfer-progress.component';
import { ConfirmButtonComponent } from '@web/shared/components/redesign/confirm-button/confirm-button.component';
import { BottomBarActionsDirective } from '@web/shared/directives/bottom-bar-actions.directive';
import { ReceiveActions } from '@web/store/receive/receive.actions';
import { selectReceiveTransferView } from '@web/store/receive/receive.selectors';

/** Transfer screen shown to the receiver. */
@Component({
  selector: 'app-receiver-transfer',
  imports: [BottomBarActionsDirective, ConfirmButtonComponent, TransferProgressComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-4 sm:gap-6' },
  templateUrl: './receiver-transfer.component.html',
})
export class ReceiverTransferComponent {
  /** Global store. */
  private readonly store = inject(Store);
  /** Display data of the running receive. */
  protected readonly view = this.store.selectSignal(selectReceiveTransferView);
  /** Shortcut keys that confirm a cancel. */
  protected readonly escapeKeys = ['Escape'] as const;

  /** Stops receiving and leaves the room. */
  protected cancel(): void {
    this.store.dispatch(ReceiveActions.disconnect());
  }
}
