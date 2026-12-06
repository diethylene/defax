import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArrowLeftRight, lucideHelpCircle } from '@ng-icons/lucide';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmSeparator } from '@spartan-ng/helm/separator';
import { NavComponent } from '../../../shared/components/nav/nav.component';
import type { NavItem } from '../../../shared/components/nav/nav-item.interface';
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
  /** Primary navigation items. */
  protected readonly primaryItems: NavItem[] = [
    { label: 'Send', route: '/send' },
    { label: 'Receive', route: '/receive' },
  ];
}
