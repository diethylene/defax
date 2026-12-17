import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { TransferReceiptComponent } from '@web/core/components/transfer-receipt/transfer-receipt.component';
import { ReceiveActions } from '@web/store/receive/receive.actions';
import { selectReceiveReceiptView } from '@web/store/receive/receive.selectors';

/** Shows the result of a finished receive. */
@Component({
  selector: 'app-receive-complete',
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
export class ReceiveCompleteComponent {
  /** Global store. */
  private readonly store = inject(Store);
  /** Local time the complete page opened. */
  protected readonly finishedAt = new Date();
  /** Receipt page display data. */
  protected readonly view = this.store.selectSignal(selectReceiveReceiptView);

  /** Starts a new receive. */
  protected onRestart(): void {
    this.store.dispatch(ReceiveActions.reset());
  }
}
