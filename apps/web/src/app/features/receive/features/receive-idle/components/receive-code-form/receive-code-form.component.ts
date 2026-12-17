import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { disabled, FormField, form, submit, validateStandardSchema } from '@angular/forms/signals';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCheck } from '@ng-icons/lucide';
import { BrnInputOtp } from '@spartan-ng/brain/input-otp';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmFieldError } from '@spartan-ng/helm/field';
import { HlmInputOtpImports } from '@spartan-ng/helm/input-otp';
import { HlmLabel } from '@spartan-ng/helm/label';
import { HlmSeparator } from '@spartan-ng/helm/separator';
import { HlmSpinner } from '@spartan-ng/helm/spinner';
import { parseReceiveCode, type ReceiveCode } from '@web/core/utils/passcode.util';
import { ShortcutKbdComponent } from '@web/shared/components/redesign/shortcut-kbd/shortcut-kbd.component';
import { WordInputComponent } from '@web/shared/components/redesign/word-input/word-input.component';
import { PGP_WORDS_LOWER } from '@web/shared/constants/pgp-words-lower.constant';
import { ShortcutDirective } from '@web/shared/directives/shortcut.directive';
import type { CodeEntry, CodeFieldValidity } from '@web/store/receive/code-entry.type';
import * as Match from 'effect/Match';
import * as Option from 'effect/Option';
import * as Schema from 'effect/Schema';
import {
  type ReceiveCodeFields,
  ReceiveCodeFieldsSchema,
} from '../../models/receive-code-fields.model';
import { pinValidity, wordValidity } from '../../utils/code-field-validity.util';

/** Visual state of the PIN field. */
type PinState = 'idle' | 'valid' | 'invalid';

/** Empty field values for a fresh form. */
const EMPTY_FIELDS: ReceiveCodeFields = { pin: '', word1: '', word2: '' };

/** Left PIN slot indices in display order. */
const PIN_LEFT_SLOTS: readonly number[] = [0, 1, 2];

/** Right PIN slot indices in display order. */
const PIN_RIGHT_SLOTS: readonly number[] = [3, 4, 5];

/** Keys that move focus from Word 1 to Word 2. */
const WORD_SEPARATORS: ReadonlySet<string> = new Set([' ', '-']);

/** Standard schema adapter for the receive code fields. */
const RECEIVE_CODE_STANDARD_SCHEMA = Schema.toStandardSchemaV1(ReceiveCodeFieldsSchema);

/** Collects the three receive code fields and emits the parsed code. */
@Component({
  selector: 'app-receive-code-form',
  imports: [
    BrnInputOtp,
    FormField,
    HlmButton,
    HlmFieldError,
    HlmInputOtpImports,
    HlmLabel,
    HlmSeparator,
    HlmSpinner,
    NgIcon,
    ShortcutDirective,
    ShortcutKbdComponent,
    WordInputComponent,
  ],
  providers: [provideIcons({ lucideCheck })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './receive-code-form.component.html',
})
export class ReceiveCodeFormComponent {
  /** True while the receive is connecting and fields are locked. */
  readonly connecting = input(false);
  /** Whether word inputs present chips instead of the popover. */
  readonly chips = input(false);
  /** Emits the parsed code when the form connects. */
  readonly connect = output<ReceiveCode>();
  /** Emits each field's validity after it loses focus. */
  readonly fieldChecked = output<{ field: keyof CodeEntry; validity: CodeFieldValidity }>();

  /** Form model; the form writes straight into it. */
  private readonly model = signal<ReceiveCodeFields>(EMPTY_FIELDS);

  /** Signal form with schema validation and disabling while connecting. */
  private readonly codeForm = form(this.model, (path) => {
    // Angular calls function-valued schemas as logic functions, and Effect's standard schema is callable.
    validateStandardSchema(path, () => RECEIVE_CODE_STANDARD_SCHEMA);
    disabled(path.pin, { when: () => this.connecting() });
    disabled(path.word1, { when: () => this.connecting() });
    disabled(path.word2, { when: () => this.connecting() });
  });

  /** PIN validity derived from the field value. */
  private readonly pinCheck = computed(() => pinValidity(this.codeForm.pin().value()));
  /** Word 1 validity derived from the field value. */
  private readonly word1Check = computed(() => wordValidity(this.codeForm.word1().value()));
  /** Word 2 validity derived from the field value. */
  private readonly word2Check = computed(() => wordValidity(this.codeForm.word2().value()));
  /** Whether all three fields hold valid values. */
  readonly valid = computed(
    () =>
      this.pinCheck() === 'valid' && this.word1Check() === 'valid' && this.word2Check() === 'valid',
  );
  /** Visual state of the PIN field. */
  protected readonly pinState = computed<PinState>(() =>
    Match.value({ validity: this.pinCheck(), touched: this.codeForm.pin().touched() }).pipe(
      Match.when({ validity: 'valid' }, (): PinState => 'valid'),
      Match.when({ touched: false }, (): PinState => 'idle'),
      Match.orElse((): PinState => 'invalid'),
    ),
  );
  /** First PIN validation message shown after blur. */
  protected readonly pinError = computed(() => {
    if (this.pinState() !== 'invalid') return '';
    return (
      this.codeForm
        .pin()
        .errors()
        .find((error) => error.message !== undefined)?.message ?? ''
    );
  });
  /** Left PIN slot indices. */
  protected readonly pinLeftSlots = PIN_LEFT_SLOTS;
  /** Right PIN slot indices. */
  protected readonly pinRightSlots = PIN_RIGHT_SLOTS;
  /** Presentation mode passed to the word inputs. */
  protected readonly wordMode = computed<'popover' | 'chips'>(() =>
    this.chips() ? 'chips' : 'popover',
  );
  /** Lowercased PGP words offered as suggestions. */
  protected readonly suggestions = PGP_WORDS_LOWER;
  /** Total number of PGP words for the match count. */
  protected readonly vocabularySize = PGP_WORDS_LOWER.length;
  /** Shortcut keys shown on the Connect button. */
  protected readonly connectKeys = ['Enter'] as const;

  /** Document used to read the active element. */
  private readonly document = inject(DOCUMENT);
  /** PIN input host element used to focus its inner input. */
  private readonly pinInput = viewChild('pinInput', { read: ElementRef });
  /** First word input focused when the PIN completes. */
  private readonly word1Input = viewChild('word1Input', { read: WordInputComponent });
  /** Second word input focused after the first word or separator keys. */
  private readonly word2Input = viewChild('word2Input', { read: WordInputComponent });

  /**
   * Fills all three fields, closes any open suggestion lists, and reports their validity.
   * @param fields Field values to write into the form.
   */
  fill(fields: ReceiveCodeFields): void {
    this.model.set(fields);
    this.codeForm.pin().markAsTouched();
    this.codeForm.word1().markAsTouched();
    this.codeForm.word2().markAsTouched();
    this.word1Input()?.dismiss();
    this.word2Input()?.dismiss();
    this.fieldChecked.emit({ field: 'pin', validity: pinValidity(fields.pin) });
    this.fieldChecked.emit({ field: 'word1', validity: wordValidity(fields.word1) });
    this.fieldChecked.emit({ field: 'word2', validity: wordValidity(fields.word2) });
  }

  /** Submits the valid form and emits the parsed code. */
  submit(): void {
    if (this.connecting()) return;
    // async: signal forms' submit() requires the action to return a Promise.
    void submit(this.codeForm, async () => {
      const { pin, word1, word2 } = this.model();
      Option.match(parseReceiveCode(`${pin}-${word1}-${word2}`), {
        onSome: (code) => this.connect.emit(code),
        onNone: () => undefined,
      });
    });
  }

  /**
   * Prevents the native submit and submits through the form.
   * @param event Native form submit event.
   */
  protected onSubmit(event: Event): void {
    event.preventDefault();
    this.submit();
  }

  /** Moves focus from a completed PIN to Word 1 only when focus is inside the PIN input. */
  protected onPinCompleted(): void {
    if (!this.pinHasFocus()) return;
    this.word1Input()?.focus();
  }

  /** Moves focus from an accepted Word 1 suggestion to Word 2. */
  protected onWord1Accepted(): void {
    this.word2Input()?.focus();
  }

  /**
   * Handles separator keys and Backspace in Word 1.
   * @param event Keyboard event from the Word 1 input.
   */
  protected onWord1Keydown(event: KeyboardEvent): void {
    Match.value(event.key).pipe(
      Match.when(
        (key) => WORD_SEPARATORS.has(key),
        () => this.advanceFromWord1(event),
      ),
      Match.when('Backspace', () => this.backspaceToPin(event)),
      Match.orElse(() => undefined),
    );
  }

  /**
   * Handles Backspace in an empty Word 2 field.
   * @param event Keyboard event from the Word 2 input.
   */
  protected onWord2Keydown(event: KeyboardEvent): void {
    Match.value(event.key).pipe(
      Match.when('Backspace', () => this.backspaceToWord1(event)),
      Match.orElse(() => undefined),
    );
  }

  /**
   * Reports a field's validity after it loses focus.
   * @param field Field that lost focus.
   */
  protected onFieldBlur(field: keyof CodeEntry): void {
    this.fieldChecked.emit({ field, validity: this.validityOf(field) });
  }

  /**
   * Moves focus to Word 2 and suppresses the separator key.
   * @param event Keyboard event from the Word 1 input.
   */
  private advanceFromWord1(event: KeyboardEvent): void {
    event.preventDefault();
    this.word2Input()?.focus();
  }

  /**
   * Moves focus to the PIN when Backspace is pressed in an empty Word 1 field.
   * @param event Keyboard event from the Word 1 input.
   */
  private backspaceToPin(event: KeyboardEvent): void {
    if (this.codeForm.word1().value().length > 0) return;
    event.preventDefault();
    this.focusPin();
  }

  /**
   * Moves focus to Word 1 when Backspace is pressed in an empty Word 2 field.
   * @param event Keyboard event from the Word 2 input.
   */
  private backspaceToWord1(event: KeyboardEvent): void {
    if (this.codeForm.word2().value().length > 0) return;
    event.preventDefault();
    this.word1Input()?.focus();
  }

  /**
   * Whether focus currently sits inside the PIN input host.
   * @returns True when the active element is the PIN host or one of its descendants.
   */
  private pinHasFocus(): boolean {
    const host = this.pinInput()?.nativeElement;
    return host instanceof HTMLElement && host.contains(this.document.activeElement);
  }

  /** Focuses the PIN input's inner element. */
  private focusPin(): void {
    const host = this.pinInput()?.nativeElement;
    if (!(host instanceof HTMLElement)) return;
    const input = host.querySelector('input');
    if (!(input instanceof HTMLInputElement)) return;
    input.focus();
  }

  /**
   * Reads the validity of one field from the form state.
   * @param field Field to classify.
   * @returns Validity of the field.
   */
  private validityOf(field: keyof CodeEntry): CodeFieldValidity {
    return Match.value(field).pipe(
      Match.when('pin', () => this.pinCheck()),
      Match.when('word1', () => this.word1Check()),
      Match.when('word2', () => this.word2Check()),
      Match.exhaustive,
    );
  }
}
