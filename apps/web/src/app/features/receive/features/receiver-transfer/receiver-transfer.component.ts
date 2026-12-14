import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { HlmButton } from '@spartan-ng/helm/button';
import { PageShellComponent } from '@web/core/components/page-shell/page-shell.component';
import { ProgressTransferComponent } from '@web/core/components/transfer/progress-transfer/progress-transfer.component';
import { ReceiveActions } from '@web/store/receive/receive.actions';
import { selectReceiveProgress } from '@web/store/receive/receive.selectors';

/** Transfer screen shown to the receiver. */
@Component({
  selector: 'app-receiver-transfer',
  imports: [PageShellComponent, ProgressTransferComponent, HlmButton],
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './receiver-transfer.component.html',
})
export class ReceiverTransferComponent {
  /** Global store. */
  private readonly store = inject(Store);
  /** Values the progress view shows. */
  protected readonly progress = this.store.selectSignal(selectReceiveProgress);

  /** Stops receiving and leaves the room. */
  protected cancel(): void {
    this.store.dispatch(ReceiveActions.disconnect());
  }
}
