import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmCard, HlmCardContent } from '@spartan-ng/helm/card';
import { FingerprintCardComponent } from '@web/core/components/fingerprint-card/fingerprint-card.component';
import { PageShellComponent } from '@web/core/components/page-shell/page-shell.component';
import { SasNumberComponent } from '@web/core/components/sas-number/sas-number.component';
import { ReceiveActions } from '@web/store/receive/receive.actions';
import { selectReceiveConfirmation } from '@web/store/receive/receive.selectors';

/** Asks the user to confirm the sender, the file, and the verification number. */
@Component({
  selector: 'app-receive-confirm',
  imports: [
    PageShellComponent,
    SasNumberComponent,
    FingerprintCardComponent,
    HlmButton,
    HlmCard,
    HlmCardContent,
  ],
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './receive-confirm.component.html',
})
export class ReceiveConfirmComponent {
  /** Global store. */
  private readonly store = inject(Store);
  /** What both peers compare before the transfer starts. */
  protected readonly confirmation = this.store.selectSignal(selectReceiveConfirmation);

  /** Declines the transfer and disconnects. */
  protected decline(): void {
    this.store.dispatch(ReceiveActions.disconnect());
  }

  /** Accepts the transfer. */
  protected accept(): void {
    this.store.dispatch(ReceiveActions.accepted());
  }
}
