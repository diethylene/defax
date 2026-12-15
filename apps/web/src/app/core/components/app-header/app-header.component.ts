import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArrowLeftRight, lucideHelpCircle } from '@ng-icons/lucide';
import { Store } from '@ngrx/store';
import { HlmButton } from '@spartan-ng/helm/button';
import { logoTarget } from '@web/core/utils/logo-target.util';
import { StatusDotComponent } from '@web/shared/components/redesign/status-dot/status-dot.component';
import { ToneBadgeComponent } from '@web/shared/components/redesign/tone-badge/tone-badge.component';
import { selectSignalingBadge } from '@web/store/connectivity/connectivity.selectors';
import { selectUrl } from '@web/store/router/router.selectors';
import { ThemeToggleComponent } from '../theme-toggle/theme-toggle.component';

/** Redesign top header with the wordmark, signaling badge, Help link and theme toggle. */
@Component({
  selector: 'app-header',
  imports: [
    RouterLink,
    RouterLinkActive,
    NgIcon,
    HlmButton,
    ToneBadgeComponent,
    StatusDotComponent,
    ThemeToggleComponent,
  ],
  providers: [provideIcons({ lucideArrowLeftRight, lucideHelpCircle })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app-header.component.html',
})
export class AppHeaderComponent {
  /** Global store the current route and signaling badge are read from. */
  private readonly store = inject(Store);
  /** Router URL, undefined before the first navigation though the selector types it as string. */
  private readonly url = this.store.selectSignal(selectUrl);
  /** Where the wordmark links and how it is announced. */
  protected readonly logo = computed(() => logoTarget(this.url()));
  /** Signaling server badge shown on the right. */
  protected readonly badge = this.store.selectSignal(selectSignalingBadge);
}
