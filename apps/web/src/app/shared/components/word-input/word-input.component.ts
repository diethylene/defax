import type { ElementRef } from '@angular/core';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import type { FormValueControl, ValidationError } from '@angular/forms/signals';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCheck } from '@ng-icons/lucide';
import { provideBrnPopoverDefaultOptions } from '@spartan-ng/brain/popover';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmField, HlmFieldError, HlmFieldLabel } from '@spartan-ng/helm/field';
import {
  HlmInputGroup,
  HlmInputGroupAddon,
  HlmInputGroupInput,
} from '@spartan-ng/helm/input-group';
import { HlmPopover, HlmPopoverContent, HlmPopoverPortal } from '@spartan-ng/helm/popover';
import * as Match from 'effect/Match';
import { ShortcutKbdComponent } from '../shortcut-kbd/shortcut-kbd.component';

/** Visual state of the word field. */
type FieldState = 'idle' | 'valid' | 'invalid';

/** Maximum number of suggestion chips shown at once. */
const CHIP_LIMIT = 3;

/** One suggestion row in the popover listbox. */
interface WordOption {
  /** DOM id for aria-activedescendant. */
  readonly id: string;
  /** Suggested word. */
  readonly word: string;
  /** Whether the row is the highlighted first match. */
  readonly highlighted: boolean;
  /** Whether the row shows the Tab shortcut. */
  readonly showTab: boolean;
}

/**
 * Computes the field state from the value and validation flags.
 * @param hasValue Whether the value has visible text.
 * @param invalid Whether the bound form field is invalid.
 * @param touched Whether the bound form field has been blurred.
 * @returns Visual state for the field.
 */
const fieldStateFor = (hasValue: boolean, invalid: boolean, touched: boolean): FieldState => {
  if (invalid) return touched ? 'invalid' : 'idle';
  return hasValue ? 'valid' : 'idle';
};

/**
 * Filters suggestions that start with the typed value.
 * @param value Current field text.
 * @param suggestions Candidate words.
 * @returns Matching words in suggestion order.
 */
const matchesFor = (value: string, suggestions: readonly string[]): readonly string[] => {
  if (value.trim().length === 0) return [];
  const prefix = value.toLowerCase();
  return suggestions.filter((suggestion) => suggestion.toLowerCase().startsWith(prefix));
};

/**
 * Reads the first message from a list of validation errors.
 * @param errors Validation errors from the form field.
 * @returns First message, or an empty string when none is set.
 */
const errorMessageFor = (errors: readonly ValidationError.WithOptionalFieldTree[]): string =>
  errors.find((error) => error.message !== undefined)?.message ?? '';

/** Text field with ghost completion, a popover listbox on desktop, and chips on mobile. */
@Component({
  selector: 'app-word-input',
  imports: [
    NgIcon,
    HlmButton,
    HlmField,
    HlmFieldError,
    HlmFieldLabel,
    HlmInputGroup,
    HlmInputGroupAddon,
    HlmInputGroupInput,
    HlmPopover,
    HlmPopoverContent,
    HlmPopoverPortal,
    ShortcutKbdComponent,
  ],
  providers: [
    provideIcons({ lucideCheck }),
    provideBrnPopoverDefaultOptions({ restoreFocus: false }),
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  templateUrl: './word-input.component.html',
})
export class WordInputComponent implements FormValueControl<string> {
  /** Bound field value; the form writes straight into it. */
  readonly value = model<string>('');
  /** Whether the bound form field has been touched. */
  readonly touched = input(false);
  /** Whether the bound form field is invalid. */
  readonly invalid = input(false);
  /** Validation errors bound from the form field. */
  readonly errors = input<readonly ValidationError.WithOptionalFieldTree[]>([]);
  /** Whether the bound form field is disabled. */
  readonly disabled = input(false);
  /** Visible label above the field. */
  readonly label = input.required<string>();
  /** Element id used by the input and its ARIA relationships. */
  readonly inputId = input.required<string>();
  /** Candidate words filtered against the typed text. */
  readonly suggestions = input.required<readonly string[]>();
  /** Total number of words in the vocabulary for the match footer. */
  readonly vocabularySize = input.required<number>();
  /** Presentation for the suggestions: popover listbox or inline chips. */
  readonly mode = input<'popover' | 'chips'>('popover');

  /** Emits a word when the user picks a suggestion or accepts it with Tab. */
  readonly accepted = output<string>();
  /** Emits when the field loses focus so the form can mark it touched. */
  readonly touch = output<void>();

  /** The native input element that owns the typed text. */
  private readonly inputElement = viewChild.required<ElementRef<HTMLInputElement>>('inputElement');
  /** Id for the popover listbox. */
  protected readonly listboxId = computed(() => `${this.inputId()}-listbox`);
  /** Id for the validation message. */
  protected readonly errorId = computed(() => `${this.inputId()}-error`);
  /** Prefix for each option id. */
  private readonly optionIdPrefix = computed(() => `${this.inputId()}-option-`);
  /** Key caps shown on the highlighted match. */
  protected readonly tabKey: readonly string[] = ['Tab'];

  /** Whether the input currently has focus. */
  private readonly focused = signal(false);
  /** Whether an outside dismissal closed the popover until the next focus or edit. */
  private readonly dismissed = signal(false);

  /** Words that match the typed prefix. */
  protected readonly matches = computed(() => matchesFor(this.value(), this.suggestions()));
  /** Matches rendered as chips, capped at three. */
  protected readonly chipMatches = computed(() => this.matches().slice(0, CHIP_LIMIT));
  /** Whether the chips row is shown for the current value. */
  protected readonly chipsVisible = computed(() => {
    const value = this.value().trim().toLowerCase();
    return (
      this.matches().length > 0 && !this.suggestions().some((word) => word.toLowerCase() === value)
    );
  });
  /** Popover rows with ids and highlight state. */
  protected readonly options = computed<readonly WordOption[]>(() => {
    const matches = this.matches();
    return matches.map((word, index) => ({
      id: `${this.optionIdPrefix()}${index}`,
      word,
      highlighted: index === 0,
      showTab: index === 0 && matches.length === 1,
    }));
  });
  /** Remainder of the first match shown as ghost text. */
  protected readonly ghost = computed(() => {
    const match = this.matches()[0];
    if (match === undefined) return '';
    return match.slice(this.value().length);
  });
  /** The single match Tab accepts, or undefined when there are zero or several. */
  private readonly singleMatch = computed(() => {
    const matches = this.matches();
    return matches.length === 1 ? matches[0] : undefined;
  });
  /** Visual state from the value and form flags. */
  protected readonly fieldState = computed(() =>
    fieldStateFor(this.value().trim().length > 0, this.invalid(), this.touched()),
  );
  /** Whether the field shows the green valid border and check. */
  protected readonly valid = computed(() => this.fieldState() === 'valid');
  /** First error message shown under the field. */
  protected readonly errorMessage = computed(() =>
    this.fieldState() === 'invalid' ? errorMessageFor(this.errors()) : '',
  );
  /** Whether the popover listbox is open. */
  protected readonly popoverOpen = computed(
    () =>
      !this.disabled() &&
      this.mode() === 'popover' &&
      this.focused() &&
      !this.dismissed() &&
      this.matches().length > 0,
  );
  /** Id of the highlighted option for the input's aria-activedescendant. */
  protected readonly activeDescendant = computed(() => {
    if (!this.popoverOpen()) return undefined;
    return this.options()[0]?.id;
  });

  /** Focuses the inner text input. */
  focus(): void {
    this.inputElement().nativeElement.focus();
  }

  /** Closes the suggestion list until the next edit. */
  dismiss(): void {
    this.dismissed.set(true);
  }

  /** Copies the typed text into the model and reopens a dismissed popover. */
  protected onInput(): void {
    if (this.disabled()) return;
    this.value.set(this.inputElement().nativeElement.value);
    this.dismissed.set(false);
  }

  /**
   * Accepts the single match when Tab is pressed in popover mode.
   * @param event Keyboard event from the input.
   */
  protected onKeydown(event: KeyboardEvent): void {
    Match.value(event.key).pipe(
      Match.when('Tab', () => this.acceptOnTab(event)),
      Match.orElse(() => undefined),
    );
  }

  /** Marks the input focused and clears an outside dismissal. */
  protected onFocus(): void {
    this.focused.set(true);
    this.dismissed.set(false);
  }

  /** Marks the input blurred and reports the touch to the form. */
  protected onBlur(): void {
    this.focused.set(false);
    this.dismissed.set(false);
    this.touch.emit();
  }

  /**
   * Records an outside dismissal so the popover stays closed until the next edit or focus.
   * @param state Overlay state reported by the popover.
   */
  protected onPopoverState(state: 'open' | 'closed'): void {
    if (state === 'closed') this.dismissed.set(true);
  }

  /**
   * Accepts a suggested word.
   * @param word Word to write into the field.
   */
  protected accept(word: string): void {
    if (this.disabled()) return;
    this.value.set(word);
    this.dismissed.set(false);
    this.accepted.emit(word);
  }

  /**
   * Accepts the only match in popover mode when Tab is pressed.
   * @param event Keyboard event from the input.
   */
  private acceptOnTab(event: KeyboardEvent): void {
    const match = Match.value(this.mode()).pipe(
      Match.when('popover', () => this.singleMatch()),
      Match.when('chips', () => undefined),
      Match.exhaustive,
    );
    if (match === undefined) return;
    event.preventDefault();
    this.accept(match);
  }
}
