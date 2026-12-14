import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { HlmButton } from '@spartan-ng/helm/button';
import { PageShellComponent } from '@web/core/components/page-shell/page-shell.component';
import { ProgressTransferComponent } from '@web/core/components/transfer/progress-transfer/progress-transfer.component';
import { SendActions } from '@web/store/send/send.actions';
import { selectSendProgress } from '@web/store/send/send.selectors';

/** Transfer screen shown to the sender. */
@Component({
  selector: 'app-sender-transfer',
  imports: [PageShellComponent, ProgressTransferComponent, HlmButton],
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './sender-transfer.component.html',
})
export class SenderTransferComponent {
  /** Global store. */
  private readonly store = inject(Store);

  /** Values the progress view shows. */
  protected readonly progress = this.store.selectSignal(selectSendProgress);

  /** Stops sending and leaves the room. */
  protected cancel(): void {
    this.store.dispatch(SendActions.disconnect());
  }
}
