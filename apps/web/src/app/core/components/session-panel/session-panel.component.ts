import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronDown, lucideChevronUp } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDrawerImports } from '@spartan-ng/helm/drawer';
import type { SessionColumnView } from '@web/core/interfaces/session-column-view.interface';
import { StatusDotComponent } from '@web/shared/components/redesign/status-dot/status-dot.component';
import { SideColumnComponent } from '../side-column/side-column.component';

/** Shows the side column as cards on desktop and as a bottom bar with a drawer on phones. */
@Component({
  selector: 'app-session-panel',
  imports: [NgIcon, HlmButtonImports, HlmDrawerImports, SideColumnComponent, StatusDotComponent],
  providers: [provideIcons({ lucideChevronDown, lucideChevronUp })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  templateUrl: './session-panel.component.html',
})
export class SessionPanelComponent {
  /** Flow-specific session rows, status, live flag and preflight visibility. */
  readonly view = input.required<SessionColumnView>();
}
