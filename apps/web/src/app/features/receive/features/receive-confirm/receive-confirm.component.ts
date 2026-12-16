import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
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
  /** Display data of the verify step. */
  protected readonly view = this.store.selectSignal(selectReceiveVerifyView);
  /** Desktop hold button whose inner control takes focus when the page opens. */
  private readonly holdButton = viewChild.required<ElementRef<HTMLElement>>('holdButton');
  /** Shortcut keys that hold to accept. */
  protected readonly acceptKeys = ['Enter'] as const;
  /** Shortcut keys that decline after a second press. */
  protected readonly declineKeys = ['Escape'] as const;

  /** Focuses the hold button once the first render completes. */
  constructor() {
    afterNextRender(() => {
      this.holdButton().nativeElement.querySelector<HTMLButtonElement>('button')?.focus();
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
