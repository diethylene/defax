import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { HlmButton } from '@spartan-ng/helm/button';
import type { NavItem } from './nav-item.interface';

/** Horizontal navigation bar built from a list of router links. */
@Component({
  selector: 'app-nav',
  imports: [RouterLink, RouterLinkActive, HlmButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './nav.component.html',
})
export class NavComponent {
  /** Links rendered by the bar. */
  readonly items = input.required<NavItem[]>();
  /** Accessible label for the nav landmark. */
  readonly ariaLabel = input('Navigation');
}
