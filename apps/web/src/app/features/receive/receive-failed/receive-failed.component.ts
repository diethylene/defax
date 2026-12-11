import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { ReceiveActions } from '@web/store/receive/receive.actions';
import { selectReceiveErrorCopy } from '@web/store/receive/receive.selectors';
import { TransferFailedComponent } from '../../../core/components/transfer/transfer-failed/transfer-failed.component';

/** Shows why a receive stopped and offers to start over. */
@Component({
  selector: 'app-receive-failed',
  imports: [TransferFailedComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let copy = error();
    @if (copy) {
      <app-transfer-failed mode="receive" [error]="copy" (restart)="onRestart()" />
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
