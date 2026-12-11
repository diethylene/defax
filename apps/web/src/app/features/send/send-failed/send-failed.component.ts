import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { TransferFailedComponent } from '../../../core/components/transfer/transfer-failed/transfer-failed.component';
import { SendActions } from '../../../store/send/send.actions';
import { selectSendErrorCopy } from '../../../store/send/send.selectors';

/** Shows why a send stopped and offers to start over. */
@Component({
  selector: 'app-send-failed',
  imports: [TransferFailedComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let copy = error();
    @if (copy) {
      <app-transfer-failed mode="send" [error]="copy" (restart)="onRestart()" />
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
