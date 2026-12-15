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
    <div class="flex flex-col gap-5 sm:gap-6">
      <div class="hidden sm:block">
        <app-stepper
          [steps]="stepper().steps"
          [current]="stepper().current"
          variant="circles"
        />
      </div>
      <div class="sm:hidden">
        <app-stepper
          [steps]="stepper().steps"
          [current]="stepper().current"
          variant="bar"
        />
      </div>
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
