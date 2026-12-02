import { ChangeDetectionStrategy, Component, inject, type Signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideArrowLeftRight,
  lucideDownload,
  lucideHelpCircle,
  lucideUpload,
} from '@ng-icons/lucide';
import { getRouterSelectors } from '@ngrx/router-store';
import { type Action, Store } from '@ngrx/store';
import * as Match from 'effect/Match';
import { map } from 'rxjs';
import { NavComponent } from '../../../shared/components/nav/nav.component';
import type { NavItem } from '../../../shared/components/nav/nav-item.interface';
import { ReceiveActions } from '../../../store/receive/receive.actions';
import { receiveFeature } from '../../../store/receive/receive.reducer';
import type { ReceiveStatus } from '../../../store/receive/receive-transitions';
import { SendActions } from '../../../store/send/send.actions';
import { selectSendStatus } from '../../../store/send/send.selectors';
import type { SendStatus } from '../../../store/send/send-transitions';
import { ThemeToggleComponent } from '../theme-toggle/theme-toggle.component';

/** Router selectors shared by the navbar. */
const { selectUrl } = getRouterSelectors();

/** Transfer flow the navbar can send the user back to. */
type TransferFlow = 'send' | 'receive';

/** Route each transfer flow starts on. */
const idleRoutes = { send: '/send', receive: '/receive' } satisfies Record<TransferFlow, string>;

/** Action that clears each finished transfer flow. */
const resetActions = {
  send: SendActions.reset,
  receive: ReceiveActions.reset,
} satisfies Record<TransferFlow, () => Action>;

/**
 * Tells whether a mouse event is a plain left click with no modifier keys.
 * @param event Click event to inspect.
 * @returns True when the app should handle the click itself.
 */
const isPlainClick = (
  event: Pick<MouseEvent, 'button' | 'ctrlKey' | 'metaKey' | 'shiftKey' | 'altKey'>,
): boolean =>
  event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey;

/** Top navigation with the primary routes and the theme toggle. */
@Component({
  selector: 'app-navbar',
  imports: [RouterLink, NgIcon, NavComponent, ThemeToggleComponent],
  providers: [
    provideIcons({
      lucideArrowLeftRight,
      lucideUpload,
      lucideDownload,
      lucideHelpCircle,
    }),
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './navbar.component.html',
})
export class NavbarComponent {
  /** Global store. */
  private readonly store = inject(Store);

  /** Router used to open a transfer's start page. */
  private readonly router = inject(Router);

  /** URL the router is showing, used to highlight the active item. */
  protected readonly activeRoute = toSignal(
    this.store.select(selectUrl).pipe(map((url) => url ?? '')),
    { initialValue: '' },
  );

  /** Status of each transfer flow, read to decide whether a click restarts it. */
  private readonly statuses = {
    send: this.store.selectSignal(selectSendStatus),
    receive: this.store.selectSignal(receiveFeature.selectStatus),
  } satisfies Record<TransferFlow, Signal<SendStatus | ReceiveStatus>>;

  /** Primary navigation items. */
  protected readonly primaryItems: NavItem[] = [
    {
      label: 'Send',
      route: '/send',
      icon: 'lucideUpload',
      action: () => this.goToStart('send'),
    },
    {
      label: 'Receive',
      route: '/receive',
      icon: 'lucideDownload',
      action: () => this.goToStart('receive'),
    },
  ];

  /** Secondary navigation items. */
  protected readonly secondaryItems: NavItem[] = [
    {
      label: 'How it works',
      route: '/help',
      icon: 'lucideHelpCircle',
      hideLabelOnMobile: true,
    },
  ];

  /**
   * Opens a transfer's start page, resetting the flow when it has already finished.
   * @param flow Transfer flow to open.
   */
  protected goToStart(flow: TransferFlow): void {
    Match.value(this.statuses[flow]()).pipe(
      Match.tag('Done', 'Failed', () => this.store.dispatch(resetActions[flow]())),
      Match.orElse(() => this.openIdle(flow)),
    );
  }

  /**
   * Starts the send flow from the logo when the click is a plain left click.
   * @param event Click event from the logo.
   */
  protected startFromLogo(event: MouseEvent): void {
    if (!isPlainClick(event)) {
      return;
    }
    event.preventDefault();
    this.goToStart('send');
  }

  /**
   * Opens the idle page of a transfer flow.
   * @param flow Transfer flow to open.
   */
  private openIdle(flow: TransferFlow): void {
    this.router.navigateByUrl(idleRoutes[flow]);
  }
}
