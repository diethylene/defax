import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { SessionPanelComponent } from '@web/core/components/session-panel/session-panel.component';
import { selectSendSessionColumn } from '@web/store/send/send.selectors';

/** Side panel for the send flow, fed by the send session view. */
@Component({
  selector: 'app-send-side',
  imports: [SessionPanelComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-session-panel [view]="view()" />`,
})
export class SendSideComponent {
  /** Global store the send session column view is read from. */
  private readonly store = inject(Store);
  /** Send session rows, status, live flag and preflight visibility. */
  protected readonly view = this.store.selectSignal(selectSendSessionColumn);
}
