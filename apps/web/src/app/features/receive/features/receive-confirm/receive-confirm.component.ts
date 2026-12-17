import { DOCUMENT } from '@angular/common';
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  viewChild,
} from '@angular/core';
import { Store } from '@ngrx/store';
import { TransferDetailsCardComponent } from '@web/core/components/transfer-details-card/transfer-details-card.component';
import { VerificationCardComponent } from '@web/core/components/verification-card/verification-card.component';
import { ConfirmButtonComponent } from '@web/shared/components/redesign/confirm-button/confirm-button.component';
import { HoldButtonComponent } from '@web/shared/components/redesign/hold-button/hold-button.component';
import { PageHeadingComponent } from '@web/shared/components/redesign/page-heading/page-heading.component';
import { BottomBarActionsDirective } from '@web/shared/directives/bottom-bar-actions.directive';
import { ReceiveActions } from '@web/store/receive/receive.actions';
import { selectReceiveVerifyView } from '@web/store/receive/receive.selectors';

/** Asks the user to confirm the sender, the file, and the verification number. */
@Component({
  selector: 'app-receive-confirm',
  imports: [
    BottomBarActionsDirective,
    ConfirmButtonComponent,
    HoldButtonComponent,
    PageHeadingComponent,
    TransferDetailsCardComponent,
    VerificationCardComponent,
  ],
  host: { class: 'flex flex-col gap-4 sm:gap-6' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './receive-confirm.component.html',
})
export class ReceiveConfirmComponent {
  /** Global store. */
  private readonly store = inject(Store);
  /** Browser document used to check where focus currently sits. */
  private readonly document = inject(DOCUMENT);
  /** Display data of the verify step. */
  protected readonly view = this.store.selectSignal(selectReceiveVerifyView);
  /** Whether the sender's fingerprint has arrived so the hold can proceed. */
  protected readonly fingerprintReady = computed(() => this.view().digest !== undefined);
  /** Desktop hold button that takes focus once the fingerprint arrives. */
  private readonly holdButton = viewChild.required<HoldButtonComponent>('holdButton');
  /** Shortcut keys that hold to accept. */
  protected readonly acceptKeys = ['Enter'] as const;
  /** Shortcut keys that decline after a second press. */
  protected readonly declineKeys = ['Escape'] as const;

  /** Focuses the desktop hold button once the fingerprint arrives if focus is still unset. */
  constructor() {
    afterRenderEffect(() => {
      if (!this.fingerprintReady()) return;
      if (this.document.activeElement !== this.document.body) return;
      this.holdButton().focus();
    });
  }

  /** Accepts the transfer and starts receiving. */
  protected accept(): void {
    this.store.dispatch(ReceiveActions.accepted());
  }

  /** Declines the transfer and disconnects from the sender. */
  protected decline(): void {
    this.store.dispatch(ReceiveActions.disconnect());
  }
}
