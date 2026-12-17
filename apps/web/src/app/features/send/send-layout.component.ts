import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Store } from '@ngrx/store';
import { StepperComponent } from '@web/shared/components/stepper/stepper.component';
import { selectSendStepper } from '@web/store/send/send.selectors';

/** Shows the send flow stepper above its routed step. */
@Component({
  selector: 'app-send-layout',
  imports: [RouterOutlet, StepperComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './send-layout.component.html',
})
export class SendLayoutComponent {
  /** Global store the send phase is read from. */
  private readonly store = inject(Store);
  /** Labels and position of the send stepper. */
  protected readonly stepper = this.store.selectSignal(selectSendStepper);
}
