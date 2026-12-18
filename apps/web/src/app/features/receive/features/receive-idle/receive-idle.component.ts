import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideClipboard, lucideShieldCheck } from '@ng-icons/lucide';
import { Store } from '@ngrx/store';
import { HlmAlert, HlmAlertDescription, HlmAlertTitle } from '@spartan-ng/helm/alert';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmSpinner } from '@spartan-ng/helm/spinner';
import { parseReceiveCode, type ReceiveCode } from '@web/core/utils/passcode.util';
import { PageHeadingComponent } from '@web/shared/components/page-heading/page-heading.component';
import { ShortcutKbdComponent } from '@web/shared/components/shortcut-kbd/shortcut-kbd.component';
import { BottomBarActionsDirective } from '@web/shared/directives/bottom-bar-actions.directive';
import { ToastService } from '@web/shared/services/toast.service';
import type { ClipboardReadError } from '@web/shared/types/clipboard-read-error.type';
import { canReadClipboardText, clipboardText } from '@web/shared/utils/clipboard-text.util';
import { mediaQuery } from '@web/shared/utils/media-query.util';
import type { CodeEntry, CodeFieldValidity } from '@web/store/receive/code-entry.type';
import { ReceiveActions } from '@web/store/receive/receive.actions';
import { selectReceiveConnecting } from '@web/store/receive/receive.selectors';
import * as Option from 'effect/Option';
import * as Result from 'effect/Result';
import { fromEvent } from 'rxjs';
import { ReceiveCodeFormComponent } from './components/receive-code-form/receive-code-form.component';
import { fieldsFromCode } from './utils/fields-from-code.util';

/** Toast title for each reason reading the clipboard fails. */
const PASTE_ERROR_COPY = {
  ClipboardDenied: 'Clipboard Access Denied',
  ClipboardEmpty: 'No Code on the Clipboard',
} satisfies Record<ClipboardReadError['_tag'], string>;

/** Asks for the sender's code and starts the receive. */
@Component({
  selector: 'app-receive-idle',
  imports: [
    BottomBarActionsDirective,
    HlmAlert,
    HlmAlertDescription,
    HlmAlertTitle,
    HlmButton,
    HlmCardImports,
    HlmSpinner,
    NgIcon,
    PageHeadingComponent,
    ReceiveCodeFormComponent,
    ShortcutKbdComponent,
  ],
  providers: [provideIcons({ lucideClipboard, lucideShieldCheck })],
  host: { class: 'flex flex-col gap-4 sm:gap-6' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './receive-idle.component.html',
})
export class ReceiveIdleComponent {
  /** Global store. */
  private readonly store = inject(Store);
  /** Document hosting the capture-phase paste listener. */
  private readonly document = inject(DOCUMENT);
  /** Tears down the paste subscription with the page. */
  private readonly destroyRef = inject(DestroyRef);
  /** Service showing toast notifications. */
  private readonly toast = inject(ToastService);
  /** Clipboard API, or undefined when unavailable. */
  private readonly clipboard = this.document.defaultView?.navigator.clipboard;
  /** Whether the browser can read text from the clipboard. */
  protected readonly canReadClipboard = canReadClipboardText(this.clipboard);
  /** Whether the viewport is at least the desktop breakpoint. */
  private readonly wide = mediaQuery('(min-width: 40rem)');
  /** Whether word inputs present chips instead of the popover. */
  protected readonly chips = computed(() => !this.wide());
  /** Code form component owning the field state. */
  private readonly codeForm = viewChild(ReceiveCodeFormComponent);
  /** Whether all three fields are valid. */
  protected readonly valid = computed(() => this.codeForm()?.valid() ?? false);
  /** True while the receive is connecting. */
  protected readonly connecting = this.store.selectSignal(selectReceiveConnecting);
  /** Shortcut keys shown on the desktop Paste Code button. */
  protected readonly pasteKeys = ['Mod', 'V'] as const;

  /** Listens for pasted codes anywhere on the page. */
  constructor() {
    fromEvent<ClipboardEvent>(this.document, 'paste', { capture: true })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((event) => this.onDocumentPaste(event));
  }

  /**
   * Starts a receive with the entered code.
   * @param code Code parsed by the form.
   */
  protected onConnect(code: ReceiveCode): void {
    this.store.dispatch(ReceiveActions.codeEntered({ code }));
  }

  /**
   * Sends a field's validity to the side column.
   * @param change Field and its reported validity.
   */
  protected onFieldChecked(change: { field: keyof CodeEntry; validity: CodeFieldValidity }): void {
    this.store.dispatch(ReceiveActions.codeFieldChecked(change));
  }

  /** Submits the form from the phone bottom-bar Connect button. */
  protected submitCode(): void {
    this.codeForm()?.submit();
  }

  /** Reads the clipboard and fills the code fields when it holds a code. */
  protected pasteFromClipboard(): void {
    const clipboard = this.clipboard;
    if (!canReadClipboardText(clipboard)) return;
    if (this.connecting()) return;
    clipboardText(clipboard)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((result) => this.handleClipboardResult(result));
  }

  /**
   * Fills the fields when pasted page text is a full code.
   * @param event Paste event from the document.
   */
  private onDocumentPaste(event: ClipboardEvent): void {
    if (this.connecting()) return;
    const text = event.clipboardData?.getData('text/plain') ?? '';
    Option.match(parseReceiveCode(text), {
      onSome: (code) => {
        event.preventDefault();
        this.codeForm()?.fill(fieldsFromCode(code));
      },
      onNone: () => undefined,
    });
  }

  /**
   * Maps a clipboard result to a fill or a toast.
   * @param result Clipboard text read result.
   */
  private handleClipboardResult(result: Result.Result<string, ClipboardReadError>): void {
    Result.match(result, {
      onSuccess: (text) => this.fillPastedText(text),
      onFailure: (error) => this.toast.error(PASTE_ERROR_COPY[error._tag]),
    });
  }

  /**
   * Fills the fields from pasted text or shows the no-code toast.
   * @param text Clipboard text to parse.
   */
  private fillPastedText(text: string): void {
    Option.match(parseReceiveCode(text), {
      onSome: (code) => this.codeForm()?.fill(fieldsFromCode(code)),
      onNone: () => this.toast.error(PASTE_ERROR_COPY.ClipboardEmpty),
    });
  }
}
