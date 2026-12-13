import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArrowLeftRight, lucideHelpCircle } from '@ng-icons/lucide';
import { Store } from '@ngrx/store';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmSeparator } from '@spartan-ng/helm/separator';
import { logoTarget } from '@web/core/utils/logo-target.util';
import { NavComponent } from '@web/shared/components/nav/nav.component';
import type { NavItem } from '@web/shared/components/nav/nav-item.interface';
import { selectUrl } from '@web/store/router/router.selectors';
import { ThemeToggleComponent } from '../theme-toggle/theme-toggle.component';

/** Top navigation with the primary routes and the theme toggle. */
@Component({
  selector: 'app-navbar',
  imports: [
    RouterLink,
    RouterLinkActive,
    NgIcon,
    HlmButton,
    HlmSeparator,
    NavComponent,
    ThemeToggleComponent,
  ],
  providers: [provideIcons({ lucideArrowLeftRight, lucideHelpCircle })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './navbar.component.html',
})
export class NavbarComponent {
  /** Global store the current route is read from. */
  private readonly store = inject(Store);
  /** Router URL, undefined before the first navigation though the selector types it as string. */
  private readonly url = this.store.selectSignal(selectUrl);
  /** Where the logo links and how it is announced. */
  protected readonly logo = computed(() => logoTarget(this.url()));
  /** Primary navigation items. */
  protected readonly primaryItems: NavItem[] = [
    { label: 'Send', route: '/send' },
    { label: 'Receive', route: '/receive' },
  ];
}
