import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmCard, HlmCardContent } from '@spartan-ng/helm/card';
import { HlmSpinner } from '@spartan-ng/helm/spinner';
import { FingerprintCardComponent } from '@web/core/components/fingerprint-card/fingerprint-card.component';
import { PageShellComponent } from '@web/core/components/page-shell/page-shell.component';
import { SasNumberComponent } from '@web/core/components/sas-number/sas-number.component';
import { SendActions } from '@web/store/send/send.actions';
import { selectSendApproval } from '@web/store/send/send.selectors';

/** Waits while the receiver checks the sender and the file. */
@Component({
  selector: 'app-send-approve',
  imports: [
    PageShellComponent,
    SasNumberComponent,
    FingerprintCardComponent,
    HlmButton,
    HlmCard,
    HlmCardContent,
    HlmSpinner,
  ],
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './send-approve.component.html',
})
export class SendApproveComponent {
  /** Global store. */
  private readonly store = inject(Store);

  /** Verification number, peer and file the confirm screen shows. */
  protected readonly approval = this.store.selectSignal(selectSendApproval);

  /** Cancels the transfer and disconnects. */
  protected cancel(): void {
    this.store.dispatch(SendActions.disconnect());
  }
}
