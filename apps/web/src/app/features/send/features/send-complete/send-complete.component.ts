import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { TransferCompleteComponent } from '@web/core/components/transfer/transfer-complete/transfer-complete.component';
import { SendActions } from '@web/store/send/send.actions';
import { selectSendSummary } from '@web/store/send/send.selectors';

/** Shows the result of a finished send. */
@Component({
  selector: 'app-send-complete',
  imports: [TransferCompleteComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-transfer-complete
      mode="send"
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
export class SendCompleteComponent {
  /** Global store. */
  private readonly store = inject(Store);

  /** Result the complete screen shows. */
  protected readonly summary = this.store.selectSignal(selectSendSummary);

  /** Starts a new send. */
  protected onRestart(): void {
    this.store.dispatch(SendActions.reset());
  }
}
