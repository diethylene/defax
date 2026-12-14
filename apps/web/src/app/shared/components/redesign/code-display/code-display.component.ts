import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { HlmInputOtpGroup, HlmInputOtpSeparator } from '@spartan-ng/helm/input-otp';
import { chunk } from '../../../utils/chunk.util';

/** Read-only receive code: digit slots and optional words, each selectable for reading out. */
@Component({
  selector: 'app-code-display',
  imports: [HlmInputOtpGroup, HlmInputOtpSeparator],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  templateUrl: './code-display.component.html',
})
export class CodeDisplayComponent {
  /** Digits shown in read-only input-otp slots. */
  readonly digits = input.required<string>();
  /** Words shown after the digits, joined by dashes. */
  readonly words = input<readonly string[]>([]);
  /** Number of digits per slot group. */
  readonly split = input(3);
  /** Accessible label of the code group. */
  readonly label = input.required<string>();

  /** Digits split into slot groups. */
  protected readonly digitGroups = computed(() => chunk(this.digits(), this.split()));

  /**
   * Selects the text content of a code segment so it can be read aloud.
   * @param element Segment whose text is selected.
   */
  protected selectText(element: HTMLElement): void {
    const selection = document.getSelection();
    const range = document.createRange();
    range.selectNodeContents(element);
    selection?.removeAllRanges();
    selection?.addRange(range);
  }
}
