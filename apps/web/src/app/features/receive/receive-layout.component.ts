import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Store } from '@ngrx/store';
import { StepperComponent } from '@web/shared/components/stepper/stepper.component';
import { selectReceiveStepper } from '@web/store/receive/receive.selectors';

/** Shows the receive flow stepper above its routed step. */
@Component({
  selector: 'app-receive-layout',
  imports: [RouterOutlet, StepperComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './receive-layout.component.html',
})
export class ReceiveLayoutComponent {
  /** Global store the receive status is read from. */
  private readonly store = inject(Store);
  /** Labels and position of the receive stepper. */
  protected readonly stepper = this.store.selectSignal(selectReceiveStepper);
}
