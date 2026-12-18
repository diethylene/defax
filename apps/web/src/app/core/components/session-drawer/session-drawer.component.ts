import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, type TemplateRef } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronDown } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDrawerImports } from '@spartan-ng/helm/drawer';
import type { SessionColumnView } from '@web/core/interfaces/session-column-view.interface';
import { StatusDotComponent } from '@web/shared/components/status-dot/status-dot.component';
import { SideColumnComponent } from '../side-column/side-column.component';

/** Bottom-bar trigger and drawer showing the session column on phones. */
@Component({
  selector: 'app-session-drawer',
  imports: [
    NgTemplateOutlet,
    NgIcon,
    HlmButtonImports,
    HlmDrawerImports,
    SideColumnComponent,
    StatusDotComponent,
  ],
  providers: [provideIcons({ lucideChevronDown })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './session-drawer.component.html',
})
export class SessionDrawerComponent {
  /** Flow-specific session rows, status, live flag and preflight visibility. */
  readonly view = input.required<SessionColumnView>();
  /** Label template rendered inside the drawer trigger. */
  readonly triggerLabel = input.required<TemplateRef<unknown>>();
}
