import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { StepperComponent } from '@web/shared/components/redesign/stepper/stepper.component';
import { selectSendStepper } from '@web/store/send/send.selectors';

/** Shows the send flow stepper above its placeholder content. */
@Component({
  selector: 'app-send-layout',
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
      <p>send works</p>
    </div>
  `,
})
export class SendLayoutComponent {
  /** Global store the send phase is read from. */
  private readonly store = inject(Store);
  /** Labels and position of the send stepper. */
  protected readonly stepper = this.store.selectSignal(selectSendStepper);
}
