import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { SideColumnComponent } from '@web/core/components/side-column/side-column.component';
import { selectReceiveSessionColumn } from '@web/store/receive/receive.selectors';

/** Side column for the receive flow, fed by the receive session view. */
@Component({
  selector: 'app-receive-side',
  imports: [SideColumnComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-side-column [view]="view()" />`,
})
export class ReceiveSideComponent {
  /** Global store the receive session column view is read from. */
  private readonly store = inject(Store);
  /** Receive session rows, live flag and preflight visibility. */
  protected readonly view = this.store.selectSignal(selectReceiveSessionColumn);
}
