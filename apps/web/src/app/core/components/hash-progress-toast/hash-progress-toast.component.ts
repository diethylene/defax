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
      'flex w-(--width) max-[600px]:w-full items-center gap-1.5 rounded-2xl border border-border bg-popover p-4 text-[13px] text-popover-foreground shadow-[0_4px_12px_#0000001a]',
  },
  templateUrl: './hash-progress-toast.component.html',
})
export class HashProgressToastComponent {
  /** Global store. */
  private readonly store = inject(Store);

  /** Percent and file name shown while the hash runs. */
  protected readonly view = this.store.selectSignal(selectHashToast);
}
