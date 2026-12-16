import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { TransferProgressComponent } from '@web/core/components/transfer-progress/transfer-progress.component';
import { ConfirmButtonComponent } from '@web/shared/components/redesign/confirm-button/confirm-button.component';
import { BottomBarActionsDirective } from '@web/shared/directives/bottom-bar-actions.directive';
import { SendActions } from '@web/store/send/send.actions';
import { selectSendTransferView } from '@web/store/send/send.selectors';

/** Transfer screen shown to the sender. */
@Component({
  selector: 'app-sender-transfer',
  imports: [BottomBarActionsDirective, ConfirmButtonComponent, TransferProgressComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-4 sm:gap-6' },
  templateUrl: './sender-transfer.component.html',
})
export class SenderTransferComponent {
  /** Global store. */
  private readonly store = inject(Store);
  /** Display data of the running send. */
  protected readonly view = this.store.selectSignal(selectSendTransferView);
  /** Shortcut keys that confirm a cancel. */
  protected readonly escapeKeys = ['Escape'] as const;

  /** Stops sending and leaves the room. */
  protected cancel(): void {
    this.store.dispatch(SendActions.disconnect());
  }
}
