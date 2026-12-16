import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { HlmInputOtpGroup, HlmInputOtpSeparator } from '@spartan-ng/helm/input-otp';
import { chunk } from '../../../utils/chunk.util';

/** Visual size of the code display. */
type CodeDisplaySize = 'default' | 'lg';

/** Tailwind classes for each part of the code display at one size. */
interface CodeDisplayClasses {
  /** Classes for the fieldset wrapping the whole code. */
  readonly fieldset: string;
  /** Classes for the selectable segment around the digit slots. */
  readonly digitsSegment: string;
  /** Classes for the wrapper around each digit group. */
  readonly digitGroup: string;
  /** Classes for each digit slot. */
  readonly digit: string;
  /** Classes for the row wrapping word dashes and boxes. */
  readonly words: string;
  /** Classes for the dash before each word. */
  readonly dash: string;
  /** Classes for each word box. */
  readonly word: string;
}

/** Tailwind classes for each display size. */
const SIZE_CLASSES = {
  default: {
    fieldset: 'm-0 flex min-w-0 flex-wrap items-center gap-2 border-0 p-0',
    digitsSegment: 'flex cursor-text items-center gap-2',
    digitGroup: 'contents',
    digit:
      'dark:bg-input/30 border-input size-9 border-y border-e text-sm shadow-xs outline-none first:rounded-s-md first:border-s last:rounded-e-md relative flex items-center justify-center font-mono tabular-nums',
    words: 'contents',
    dash: 'font-mono text-sm text-muted-foreground',
    word: 'inline-flex h-9 cursor-text items-center rounded-md border border-input bg-transparent px-2.5 font-mono text-sm text-foreground shadow-xs dark:bg-input/30',
  },
  lg: {
    fieldset:
      'm-0 flex min-w-0 flex-col gap-2.5 border-0 p-0 sm:flex-row sm:flex-wrap sm:items-center',
    digitsSegment: 'flex w-full min-w-0 cursor-text items-center gap-2 sm:w-auto sm:gap-2.5',
    digitGroup: 'grid min-w-0 flex-1 grid-cols-1 sm:contents',
    digit:
      'dark:bg-input/30 border-input relative flex h-15 min-w-0 flex-1 items-center justify-center border-y border-e font-mono text-[26px] font-medium tabular-nums shadow-xs outline-none first:rounded-s-md first:border-s last:rounded-e-md sm:h-16 sm:w-12 sm:flex-none sm:text-[28px]',
    words: 'flex w-full items-center gap-2 sm:contents',
    dash: 'font-mono text-[22px] text-muted-foreground max-sm:first:hidden',
    word: 'inline-flex h-13 min-w-0 flex-1 cursor-text items-center justify-center rounded-lg border border-input bg-transparent px-[18px] font-mono text-[22px] font-medium text-foreground shadow-xs dark:bg-input/30 sm:h-16 sm:flex-none sm:text-[26px]',
  },
} satisfies Record<CodeDisplaySize, CodeDisplayClasses>;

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
  /** Visual size of the code display. */
  readonly size = input<CodeDisplaySize>('default');

  /** Digits split into slot groups. */
  protected readonly digitGroups = computed(() => chunk(this.digits(), this.split()));
  /** Tailwind classes for the current display size. */
  protected readonly classes = computed(() => SIZE_CLASSES[this.size()]);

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
