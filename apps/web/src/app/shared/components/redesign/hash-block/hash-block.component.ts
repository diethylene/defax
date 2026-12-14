import { ChangeDetectionStrategy, Component, computed, input, viewChild } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCheck, lucideCopy } from '@ng-icons/lucide';
import { HlmButton } from '@spartan-ng/helm/button';
import { CopyDirective } from '../../../directives/copy.directive';
import { chunk } from '../../../utils/chunk.util';

/** SHA-256 checksum split into fixed-size groups with a copy button. */
@Component({
  selector: 'app-hash-block',
  imports: [HlmButton, NgIcon, CopyDirective],
  providers: [provideIcons({ lucideCopy, lucideCheck })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  templateUrl: './hash-block.component.html',
})
export class HashBlockComponent {
  /** Hex checksum to show and copy. */
  readonly hash = input.required<string>();
  /** Number of hex characters per displayed group. */
  readonly groupSize = input(8);
  /** Accessible label of the copy button. */
  readonly copyLabel = input('Copy checksum');

  /** Copy directive on the button, read for its confirmation state. */
  private readonly copy = viewChild(CopyDirective);
  /** Whether the copy confirmation is currently shown. */
  protected readonly copied = computed(() => this.copy()?.copied() ?? false);
  /** Checksum split into display groups. */
  protected readonly groups = computed(() => chunk(this.hash(), this.groupSize()));
}
