import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronRight } from '@ng-icons/lucide';
import { Store } from '@ngrx/store';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmEmptyImports } from '@spartan-ng/helm/empty';
import { HlmSeparatorImports } from '@spartan-ng/helm/separator';
import type { SessionColumnView } from '@web/core/interfaces/session-column-view.interface';
import { preflightTone } from '@web/core/utils/preflight-tone.util';
import { EventLogComponent } from '@web/shared/components/redesign/event-log/event-log.component';
import { KeyValueListComponent } from '@web/shared/components/redesign/key-value-list/key-value-list.component';
import { ToneBadgeComponent } from '@web/shared/components/redesign/tone-badge/tone-badge.component';
import { selectPreflight } from '@web/store/connectivity/connectivity.selectors';
import { selectSessionLog } from '@web/store/session-log/session-log.selectors';

/** Shared side column showing the Session, Preflight and Log sections for a flow. */
@Component({
  selector: 'app-side-column',
  imports: [
    RouterLink,
    NgTemplateOutlet,
    NgIcon,
    HlmButtonImports,
    HlmCardImports,
    HlmEmptyImports,
    HlmSeparatorImports,
    EventLogComponent,
    KeyValueListComponent,
    ToneBadgeComponent,
  ],
  providers: [provideIcons({ lucideChevronRight })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-4' },
  templateUrl: './side-column.component.html',
})
export class SideColumnComponent {
  /** Flow-specific session rows, status, live flag and preflight visibility. */
  readonly view = input.required<SessionColumnView>();
  /** Presentation of the column: cards on desktop, flat sections in the drawer. */
  readonly variant = input<'cards' | 'flat'>('cards');
  /** Global store the preflight and session log are read from. */
  private readonly store = inject(Store);
  /** Whether the column has completed its first render. */
  private readonly rendered = signal(false);
  /** Class binding for the Preflight entrance, empty until the column is on screen. */
  protected readonly preflightEnter = computed(() => (this.rendered() ? 'side-section-enter' : ''));
  /** Connectivity preflight rows and pass counts. */
  protected readonly preflight = this.store.selectSignal(selectPreflight);
  /** Session log entries shown in the Log card. */
  protected readonly entries = this.store.selectSignal(selectSessionLog);
  /** Whether the Log card has entries to render. */
  protected readonly hasEntries = computed(() => this.entries().length > 0);
  /** Tone of the Preflight count badge, from the preflight rows and pass count. */
  protected readonly preflightBadgeTone = computed(() => preflightTone(this.preflight()));
  /** Label of the Preflight count badge. */
  protected readonly preflightCount = computed(
    () => `${this.preflight().passed} of ${this.preflight().total}`,
  );

  constructor() {
    afterNextRender(() => this.rendered.set(true));
  }
}
