import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { HlmButton } from '@spartan-ng/helm/button';
import {
  PageShellComponent,
  type PageStep,
} from '@web/core/components/page-shell/page-shell.component';
import { ReceiveActions } from '@web/store/receive/receive.actions';
import { receiveFeature } from '@web/store/receive/receive.reducer';
import * as Match from 'effect/Match';
import { ReceiveCodeFormComponent } from './components/receive-code-form/receive-code-form.component';

/** Asks for the sender's code and starts the receive. */
@Component({
  selector: 'app-receive-idle',
  imports: [PageShellComponent, ReceiveCodeFormComponent, HlmButton],
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './receive-idle.component.html',
})
export class ReceiveIdleComponent {
  /** Global store. */
  private readonly store = inject(Store);

  /** Current receive status. */
  private readonly status = this.store.selectSignal(receiveFeature.selectStatus);

  /** True while the receive is connecting. */
  protected readonly connecting = computed(() =>
    Match.value(this.status()).pipe(
      Match.tag('Connecting', () => true),
      Match.orElse(() => false),
    ),
  );

  /** Steps shown beside the form. */
  protected readonly steps: PageStep[] = [
    {
      title: 'Enter the code.',
      description:
        'Establish a direct connection between sender and receiver devices by entering the code provided by the sender above.',
    },
    {
      title: 'Check the details.',
      description: 'Confirm the file and sender details are correct.',
    },
    {
      title: 'Receive the file.',
      description:
        'The file is transferred using end-to-end encryption and completes an integrity check upon confirmation.',
    },
  ];

  /**
   * Starts a receive with the entered code.
   * @param code Parsed code from the form.
   */
  protected onConnect(code: string): void {
    this.store.dispatch(ReceiveActions.codeEntered({ code }));
  }

  /** Cancels the connection attempt. */
  protected onCancel(): void {
    this.store.dispatch(ReceiveActions.disconnect());
  }
}
