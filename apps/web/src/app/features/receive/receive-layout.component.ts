import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { StepperComponent } from '@web/shared/components/redesign/stepper/stepper.component';
import { selectReceiveStepper } from '@web/store/receive/receive.selectors';

/** Shows the receive flow stepper above its placeholder content. */
@Component({
  selector: 'app-receive-layout',
  imports: [StepperComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-col gap-6">
      <app-stepper
        class="hidden sm:block"
        [steps]="stepper().steps"
        [current]="stepper().current"
        variant="circles"
      />
      <app-stepper
        class="sm:hidden"
        [steps]="stepper().steps"
        [current]="stepper().current"
        variant="bar"
      />
      <p>receive works</p>
    </div>
  `,
})
export class ReceiveLayoutComponent {
  /** Global store the receive status is read from. */
  private readonly store = inject(Store);
  /** Labels and position of the receive stepper. */
  protected readonly stepper = this.store.selectSignal(selectReceiveStepper);
}
