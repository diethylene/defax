import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideFile } from '@ng-icons/lucide';
import { Store } from '@ngrx/store';
import { HlmProgressImports } from '@spartan-ng/helm/progress';
import { selectHashToast } from '../../../store/send/send.selectors';

/** Shows how far the file hash has progressed. */
@Component({
  selector: 'app-hash-progress-toast',
  imports: [HlmProgressImports, NgIcon],
  providers: [provideIcons({ lucideFile })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class:
      'flex w-[356px] max-w-full items-center gap-1.5 rounded-2xl border border-border bg-popover p-4 text-[13px] text-popover-foreground shadow-[0_4px_12px_#0000001a]',
  },
  template: `
    <div data-icon>
      <ng-icon name="lucideFile" class="overflow-visible! text-base" aria-hidden="true" />
    </div>
    <div data-content class="min-w-0">
      <div class="flex items-center justify-between gap-2">
        <div data-title>Preparing Your File</div>
        <span class="shrink-0 tabular-nums text-muted-foreground">{{ view().percent }}%</span>
      </div>
      <div data-description class="truncate">{{ view().fileName }}</div>
      <hlm-progress [value]="view().percent" class="mt-2">
        <hlm-progress-indicator />
      </hlm-progress>
    </div>
  `,
})
export class HashProgressToastComponent {
  /** Global store. */
  private readonly store = inject(Store);

  /** Percent and file name shown while the hash runs. */
  protected readonly view = this.store.selectSignal(selectHashToast);
}
