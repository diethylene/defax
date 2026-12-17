import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { TransferFailedDialogComponent } from '@web/core/components/transfer-failed-dialog/transfer-failed-dialog.component';
import { SendActions } from '@web/store/send/send.actions';
import { selectSendErrorCopy } from '@web/store/send/send.selectors';

/** Shows why a send stopped and offers to start over. */
@Component({
  selector: 'app-send-failed',
  imports: [TransferFailedDialogComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let copy = error();
    @if (copy) {
      <app-transfer-failed-dialog mode="send" [error]="copy" (restart)="onRestart()" />
    }
  `,
})
export class SendFailedComponent {
  /** Global store. */
  private readonly store = inject(Store);

  /** Copy for the failure that stopped the send, or undefined when there is none. */
  protected readonly error = this.store.selectSignal(selectSendErrorCopy);

  /** Starts a new send. */
  protected onRestart(): void {
    this.store.dispatch(SendActions.reset());
  }
}
