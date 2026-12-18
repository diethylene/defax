import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  type ElementRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronUp } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import type { SessionColumnView } from '@web/core/interfaces/session-column-view.interface';
import { StatusDotComponent } from '@web/shared/components/status-dot/status-dot.component';
import { BottomBarActionsService } from '@web/shared/services/bottom-bar-actions.service';
import { SessionDrawerComponent } from '../session-drawer/session-drawer.component';
import { SideColumnComponent } from '../side-column/side-column.component';

/** Shows the side column as cards on desktop and as a bottom bar with a drawer on phones. */
@Component({
  selector: 'app-session-panel',
  imports: [
    NgTemplateOutlet,
    NgIcon,
    HlmButtonImports,
    SideColumnComponent,
    StatusDotComponent,
    // The class, not a barrel: @defer only splits off a directly imported class.
    SessionDrawerComponent,
  ],
  providers: [provideIcons({ lucideChevronUp })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  templateUrl: './session-panel.component.html',
})
export class SessionPanelComponent {
  /** Flow-specific session rows, status, live flag and preflight visibility. */
  readonly view = input.required<SessionColumnView>();
  /** Fixed bottom bar whose height clears the in-flow spacer. */
  private readonly bottomBar = viewChild<ElementRef<HTMLElement>>('bottomBar');
  /** Height in pixels of the fixed bottom bar. */
  protected readonly bottomBarHeight = signal(0);
  /** Bottom bar actions registered by the current page. */
  protected readonly bottomBarActions = inject(BottomBarActionsService);
  /** Tear-down scope disconnecting the bottom bar observer. */
  private readonly destroyRef = inject(DestroyRef);

  /** Starts measuring the fixed bottom bar after the first render. */
  constructor() {
    afterNextRender(() => this.observeBottomBar());
  }

  /** Observes the fixed bottom bar and records its height. */
  private observeBottomBar(): void {
    const bar = this.bottomBar()?.nativeElement;
    if (bar === undefined) return;
    const update = (): void => {
      this.bottomBarHeight.set(bar.clientHeight);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(bar);
    this.destroyRef.onDestroy(() => observer.disconnect());
  }
}
