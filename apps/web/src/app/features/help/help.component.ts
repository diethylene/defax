import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideEye,
  lucideEyeOff,
  lucideRefreshCw,
  lucideServer,
  lucideShieldCheck,
} from '@ng-icons/lucide';
import { Store } from '@ngrx/store';
import {
  HlmAccordion,
  HlmAccordionContent,
  HlmAccordionItem,
  HlmAccordionTrigger,
} from '@spartan-ng/helm/accordion';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmCard } from '@spartan-ng/helm/card';
import { DIRECT_CONNECTION_STEPS } from '@web/core/constants/direct-connection-steps.constant';
import { KEYBOARD_SHORTCUTS } from '@web/core/constants/keyboard-shortcuts.constant';
import { RELAY_PRIVACY } from '@web/core/constants/relay-privacy.constant';
import { CheckListComponent } from '@web/shared/components/redesign/check-list/check-list.component';
import { KeyValueListComponent } from '@web/shared/components/redesign/key-value-list/key-value-list.component';
import { PageHeadingComponent } from '@web/shared/components/redesign/page-heading/page-heading.component';
import { ShortcutKbdComponent } from '@web/shared/components/redesign/shortcut-kbd/shortcut-kbd.component';
import { ToneBadgeComponent } from '@web/shared/components/redesign/tone-badge/tone-badge.component';
import { relativeTime } from '@web/shared/utils/relative-time.util';
import { ConnectivityActions } from '@web/store/connectivity/connectivity.actions';
import { selectNetworkView } from '@web/store/connectivity/connectivity.selectors';
import { interval } from 'rxjs';

/** How often the "Checked" line is recomputed, in milliseconds. */
const CHECKED_LABEL_TICK_MS = 30_000;

/** Explains how a transfer works, what the server sees, and how to get a direct connection. */
@Component({
  selector: 'app-help',
  imports: [
    NgTemplateOutlet,
    NgIcon,
    HlmAccordion,
    HlmAccordionContent,
    HlmAccordionItem,
    HlmAccordionTrigger,
    HlmButton,
    HlmCard,
    CheckListComponent,
    KeyValueListComponent,
    PageHeadingComponent,
    ShortcutKbdComponent,
    ToneBadgeComponent,
  ],
  providers: [
    provideIcons({ lucideEye, lucideEyeOff, lucideRefreshCw, lucideServer, lucideShieldCheck }),
  ],
  host: { class: 'page-transition block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './help.component.html',
})
export class HelpComponent {
  /** Global store the connectivity state is read from. */
  private readonly store = inject(Store);
  /** Tears down the label tick with the component. */
  private readonly destroyRef = inject(DestroyRef);
  /** Current time in milliseconds, advanced on every tick. */
  private readonly nowMs = signal(Date.now());
  /** Your Network card view for the current connectivity state. */
  protected readonly network = this.store.selectSignal(selectNetworkView);
  /** "Checked ..." line, or undefined until a check has finished. */
  protected readonly checkedLabel = computed(() => {
    const checkedAt = this.network().checkedAt;
    if (checkedAt === undefined) return undefined;
    return `Checked ${relativeTime(this.nowMs(), checkedAt)}`;
  });
  /** Items the server sees. */
  protected readonly serverSees: readonly string[] = [
    'That two devices connected, and when',
    'Their network addresses',
    'The number at the start of the code',
  ];
  /** Items the server never sees. */
  protected readonly serverNever: readonly string[] = [
    'The file, its name, or its type',
    'The words in your code',
    'The encryption key',
  ];
  /** Relay card body, which closes with the shared privacy text. */
  protected readonly relayDescription =
    `If a network blocks direct connections, the transfer passes through a relay server. ${RELAY_PRIVACY}`;
  /** Steps offered for restoring a direct connection. */
  protected readonly directConnectionSteps = DIRECT_CONNECTION_STEPS;
  /** Keyboard shortcut rows shown in the aside card. */
  protected readonly shortcuts = KEYBOARD_SHORTCUTS;

  /** Ticks the clock so the "Checked" line stays current. */
  constructor() {
    interval(CHECKED_LABEL_TICK_MS)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.nowMs.set(Date.now()));
  }

  /** Re-runs the connectivity self-check. */
  protected onCheckAgain(): void {
    this.store.dispatch(ConnectivityActions.check());
  }
}
