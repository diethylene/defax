import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { HlmSpinner } from '@spartan-ng/helm/spinner';
import { TransferDetailsCardComponent } from '@web/core/components/transfer-details-card/transfer-details-card.component';
import { VerificationCardComponent } from '@web/core/components/verification-card/verification-card.component';
import { ConfirmButtonComponent } from '@web/shared/components/redesign/confirm-button/confirm-button.component';
import { PageHeadingComponent } from '@web/shared/components/redesign/page-heading/page-heading.component';
import { BottomBarActionsDirective } from '@web/shared/directives/bottom-bar-actions.directive';
import { SendActions } from '@web/store/send/send.actions';
import { selectSendVerifyView } from '@web/store/send/send.selectors';

/** Waits while the receiver checks the sender and the file. */
@Component({
  selector: 'app-send-approve',
  imports: [
    BottomBarActionsDirective,
    ConfirmButtonComponent,
    HlmSpinner,
    PageHeadingComponent,
    TransferDetailsCardComponent,
    VerificationCardComponent,
  ],
  host: { class: 'flex flex-col gap-4 sm:gap-6' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './send-approve.component.html',
})
export class SendApproveComponent {
  /** Global store. */
  private readonly store = inject(Store);
  /** Display data of the verify step. */
  protected readonly view = this.store.selectSignal(selectSendVerifyView);
  /** Shortcut keys that cancel after a second press. */
  protected readonly cancelKeys = ['Escape'] as const;

  /** Cancels the transfer and disconnects. */
  protected cancel(): void {
    this.store.dispatch(SendActions.disconnect());
  }
}
