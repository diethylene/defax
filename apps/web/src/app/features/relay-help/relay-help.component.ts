import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Store } from '@ngrx/store';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmCard, HlmCardDescription, HlmCardTitle } from '@spartan-ng/helm/card';
import { PageShellComponent } from '@web/core/components/page-shell/page-shell.component';
import { StatusPillComponent } from '@web/core/components/status-bar/status-pill.component';
import { statusStates } from '@web/core/components/status-bar/status-states.mapping';
import { RELAY_PRIVACY } from '@web/core/constants/relay-privacy.constant';
import { relativeTime } from '@web/shared/utils/relative-time.util';
import { ConnectivityActions } from '@web/store/connectivity/connectivity.actions';
import { connectivityFeature } from '@web/store/connectivity/connectivity.reducer';
import { selectNeedsRelay } from '@web/store/connectivity/connectivity.selectors';
import type { Readiness } from '@web/store/connectivity/connectivity-status.type';
import { interval } from 'rxjs';

/** How often the "Checked" line is recomputed, in milliseconds. */
const CHECKED_LABEL_TICK_MS = 30_000;

/** Steps that may restore a direct connection, in the order to try them. */
const directConnectionSteps: readonly string[] = [
  'Turn off any VPN or proxy, then check again.',
  "Try another network. Home Wi-Fi or a phone hotspot often works where work, school, or public Wi-Fi doesn't.",
  "Ask your IT team to allow outbound UDP traffic, if you're on a managed network.",
  "The other person's network counts too. They can check their status at the bottom of their screen.",
];

/** Heading and subheading shown for each readiness state. */
const relayHelpCopy = {
  Checking: {
    heading: 'Checking your network',
    subheading: 'Testing whether a direct connection is possible.',
  },
  DirectPossible: {
    heading: 'Your connection can go direct',
    subheading:
      'Your network should allow a direct connection, so transfers go straight between devices.',
  },
  RelayRequired: {
    heading: 'Your connection may need a relay',
    subheading:
      'Your network appears to block direct connections, so transfers may pass through a relay server.',
  },
  Offline: {
    heading: "You're offline",
    subheading: "Can't reach the connection service. Check your internet.",
  },
} satisfies Record<Readiness['_tag'], { heading: string; subheading: string }>;

/** Explains relayed transfers and how to get a direct connection. */
@Component({
  selector: 'app-relay-help',
  imports: [
    PageShellComponent,
    StatusPillComponent,
    HlmButton,
    HlmCard,
    HlmCardTitle,
    HlmCardDescription,
  ],
  host: { class: 'page-transition block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './relay-help.component.html',
})
export class RelayHelpComponent {
  /** Global store the connectivity state is read from. */
  private readonly store = inject(Store);
  /** Tears down the label tick with the component. */
  private readonly destroyRef = inject(DestroyRef);
  /** Readiness predicted by the last self-check. */
  private readonly readiness = this.store.selectSignal(connectivityFeature.selectReadiness);
  /** When the last self-check finished, or undefined before the first one. */
  private readonly checkedAt = this.store.selectSignal(connectivityFeature.selectCheckedAt);
  /** Current time in milliseconds, advanced on every tick. */
  private readonly nowMs = signal(Date.now());

  /** Heading and subheading that follow the readiness. */
  protected readonly copy = computed(() => relayHelpCopy[this.readiness()._tag]);
  /** Copy and dot colour for the status pill. */
  protected readonly state = computed(() => statusStates[this.readiness()._tag]);
  /** "Checked ..." line, or undefined until a check has finished. */
  protected readonly checkedLabel = computed(() => {
    const checkedAt = this.checkedAt();
    if (checkedAt === undefined) return undefined;
    return `Checked ${relativeTime(this.nowMs(), checkedAt)}`;
  });
  /** Whether the prediction is a relay, which shows the relay-only cards. */
  protected readonly needsRelay = this.store.selectSignal(selectNeedsRelay);
  /** Steps offered when a relay is needed. */
  protected readonly steps = directConnectionSteps;
  /** Relay privacy text, shared with the help page. */
  protected readonly privacy = RELAY_PRIVACY;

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
