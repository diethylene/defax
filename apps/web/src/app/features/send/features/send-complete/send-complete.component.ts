import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { TransferReceiptComponent } from '@web/core/components/transfer-receipt/transfer-receipt.component';
import { SendActions } from '@web/store/send/send.actions';
import { selectSendReceiptView } from '@web/store/send/send.selectors';

/** Shows the result of a finished send. */
@Component({
  selector: 'app-send-complete',
  imports: [TransferReceiptComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-transfer-receipt
      [view]="view()"
      [finishedAt]="finishedAt"
      (restart)="onRestart()"
    />
  `,
})
export class SendCompleteComponent {
  /** Global store. */
  private readonly store = inject(Store);
  /** Local time the complete page opened. */
  protected readonly finishedAt = new Date();
  /** Receipt page display data. */
  protected readonly view = this.store.selectSignal(selectSendReceiptView);

  /** Starts a new send. */
  protected onRestart(): void {
    this.store.dispatch(SendActions.reset());
  }
}
