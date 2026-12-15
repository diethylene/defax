import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { SideColumnComponent } from '@web/core/components/side-column/side-column.component';
import { selectSendSessionColumn } from '@web/store/send/send.selectors';

/** Side column for the send flow, fed by the send session view. */
@Component({
  selector: 'app-send-side',
  imports: [SideColumnComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-side-column [view]="view()" />`,
})
export class SendSideComponent {
  /** Global store the send session column view is read from. */
  private readonly store = inject(Store);
  /** Send session rows, live flag and preflight visibility. */
  protected readonly view = this.store.selectSignal(selectSendSessionColumn);
}
