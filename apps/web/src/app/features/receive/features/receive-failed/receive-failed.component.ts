import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { TransferFailedDialogComponent } from '@web/core/components/transfer-failed-dialog/transfer-failed-dialog.component';
import { ReceiveActions } from '@web/store/receive/receive.actions';
import { selectReceiveErrorCopy } from '@web/store/receive/receive.selectors';

/** Shows why a receive stopped and offers to start over. */
@Component({
  selector: 'app-receive-failed',
  imports: [TransferFailedDialogComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let copy = error();
    @if (copy) {
      <app-transfer-failed-dialog mode="receive" [error]="copy" (restart)="onRestart()" />
    }
  `,
})
export class ReceiveFailedComponent {
  /** Global store. */
  private readonly store = inject(Store);

  /** Copy for the failure that stopped the receive, or undefined when there is none. */
  protected readonly error = this.store.selectSignal(selectReceiveErrorCopy);

  /** Starts a new receive. */
  protected onRestart(): void {
    this.store.dispatch(ReceiveActions.reset());
  }
}
