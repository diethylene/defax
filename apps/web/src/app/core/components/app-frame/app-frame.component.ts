import { ChangeDetectionStrategy, Component, computed, inject, linkedSignal } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { Store } from '@ngrx/store';
import { HlmTabs, HlmTabsList, HlmTabsTrigger } from '@spartan-ng/helm/tabs';
import type { Flow } from '@web/core/types/flow.type';
import { flowFromUrl } from '@web/core/utils/flow-from-url.util';
import { selectUrl } from '@web/store/router/router.selectors';

/** Route opened for each flow tab. */
const FLOW_ROUTES = {
  send: '/send',
  receive: '/receive',
} as const satisfies Record<Flow, string>;

/** Frame around the send and receive flows, with their tabs and a side column. */
@Component({
  selector: 'app-frame',
  imports: [RouterOutlet, HlmTabs, HlmTabsList, HlmTabsTrigger],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app-frame.component.html',
})
export class AppFrameComponent {
  /** Router used to open the selected flow. */
  private readonly router = inject(Router);
  /** Global store the router URL is read from. */
  private readonly store = inject(Store);
  /** Router URL, undefined before the first navigation though the selector types it as string. */
  private readonly url = this.store.selectSignal(selectUrl);
  /** Flow named by the current URL, send when the URL names none. */
  protected readonly flow = computed<Flow>(() => flowFromUrl(this.url()) ?? 'send');
  /** Flow the tabs show, reset to the URL flow when a navigation is canceled. */
  protected readonly activeTab = linkedSignal<Flow>(() => this.flow());

  /**
   * Opens the flow named by an activated tab.
   * @param tab Value of the activated tab.
   */
  protected onTabActivated(tab: string): void {
    const flow = flowFromUrl(`/${tab}`);
    if (flow === undefined) return;
    this.activeTab.set(flow);
    void this.router.navigateByUrl(FLOW_ROUTES[flow]).then((navigated) => {
      if (!navigated) this.activeTab.set(this.flow());
    });
  }
}
