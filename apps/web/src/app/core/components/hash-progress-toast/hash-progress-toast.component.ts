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
      'block w-[356px] max-w-full rounded-xl bg-popover p-4 text-popover-foreground shadow-lg ring-1 ring-border',
  },
  template: `
    <div class="flex items-start gap-3">
      <ng-icon name="lucideFile" size="18" class="shrink-0 pt-px" aria-hidden="true" />
      <div class="flex min-w-0 flex-1 flex-col gap-0.5">
        <div class="flex items-center justify-between gap-3">
          <span class="text-sm font-medium">Preparing Your File</span>
          <span class="text-[13px] tabular-nums text-muted-foreground">
            {{ view().percent }}%
          </span>
        </div>
        <span class="truncate text-[13px] text-muted-foreground">{{ view().fileName }}</span>
        <hlm-progress [value]="view().percent" class="mt-2">
          <hlm-progress-indicator />
        </hlm-progress>
      </div>
    </div>
  `,
})
export class HashProgressToastComponent {
  /** Global store. */
  private readonly store = inject(Store);

  /** Percent and file name shown while the hash runs. */
  protected readonly view = this.store.selectSignal(selectHashToast);
}
