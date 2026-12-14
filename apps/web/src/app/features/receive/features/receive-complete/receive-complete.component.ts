import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { TransferCompleteComponent } from '@web/core/components/transfer/transfer-complete/transfer-complete.component';
import { ReceiveActions } from '@web/store/receive/receive.actions';
import { selectReceiveSummary } from '@web/store/receive/receive.selectors';

/** Shows the result of a finished receive. */
@Component({
  selector: 'app-receive-complete',
  imports: [TransferCompleteComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-transfer-complete
      mode="receive"
      [fileName]="summary().fileName"
      [fileSize]="summary().fileSize"
      [peerBrowser]="summary().peerBrowser"
      [peerOs]="summary().peerOs"
      [timeTaken]="summary().timeTaken"
      [checksum]="summary().digest"
      (restart)="onRestart()"
    />
  `,
})
export class ReceiveCompleteComponent {
  /** Global store. */
  private readonly store = inject(Store);
  /** Result of the finished receive. */
  protected readonly summary = this.store.selectSignal(selectReceiveSummary);

  /** Starts a new receive. */
  protected onRestart(): void {
    this.store.dispatch(ReceiveActions.reset());
  }
}
