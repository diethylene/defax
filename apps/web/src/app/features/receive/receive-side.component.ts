import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { SessionPanelComponent } from '@web/core/components/session-panel/session-panel.component';
import { selectReceiveSessionColumn } from '@web/store/receive/receive.selectors';

/** Side panel for the receive flow, fed by the receive session view. */
@Component({
  selector: 'app-receive-side',
  imports: [SessionPanelComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-session-panel [view]="view()" />`,
})
export class ReceiveSideComponent {
  /** Global store the receive session column view is read from. */
  private readonly store = inject(Store);
  /** Receive session rows, status, live flag and preflight visibility. */
  protected readonly view = this.store.selectSignal(selectReceiveSessionColumn);
}
