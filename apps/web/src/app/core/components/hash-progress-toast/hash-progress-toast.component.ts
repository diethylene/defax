import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { HlmProgressImports } from '@spartan-ng/helm/progress';
import { selectHashPercent } from '../../../store/send/send.selectors';

/** Shows how far the file hash has progressed. */
@Component({
  selector: 'app-hash-progress-toast',
  imports: [HlmProgressImports],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class:
      'block w-[var(--width)] max-w-full rounded-xl border border-border bg-popover p-4 text-popover-foreground shadow-md',
  },
  template: `
    <div class="mb-2 flex items-center justify-between gap-3">
      <span class="text-sm font-medium">Calculating SHA-256 checksum</span>
      <span class="text-sm tabular-nums text-muted-foreground">
        {{ percent() }}%
      </span>
    </div>
    <hlm-progress [value]="percent()">
      <hlm-progress-indicator />
    </hlm-progress>
  `,
})
export class HashProgressToastComponent {
  /** Global store. */
  private readonly store = inject(Store);

  /** Share of the file hashed, as a whole percentage. */
  protected readonly percent = this.store.selectSignal(selectHashPercent);
}
