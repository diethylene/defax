import { DestroyRef, Directive, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import * as Result from 'effect/Result';
import { catchError, defer, from, map, type Observable, of } from 'rxjs';
import { environment } from '../../../environments/environment';

/** Directive that writes its bound value to the clipboard and shows a brief confirmation. */
@Directive({
  selector: '[appCopy]',
  host: { '(click)': 'copy()' },
})
export class CopyDirective {
  /** Text written to the clipboard when the host is clicked. */
  readonly value = input.required<string>();
  /** Emits the copied text after a successful clipboard write. */
  readonly copySucceeded = output<string>();
  /** Emits when the clipboard write fails. */
  readonly copyFailed = output<void>();

  /** Whether the copied confirmation is currently shown. */
  private readonly copiedState = signal(false);
  /** Read-only view of the copied confirmation state. */
  readonly copied = this.copiedState.asReadonly();

  /** Tear-down scope that cancels the confirmation when the host is destroyed. */
  private readonly destroyRef = inject(DestroyRef);
  /** Pending timer that hides the copied confirmation. */
  private resetTimer: ReturnType<typeof setTimeout> | undefined;

  /** Writes the bound value to the clipboard and briefly shows the confirmation. */
  copy(): void {
    const text = this.value();
    defer(() => from(navigator.clipboard.writeText(text)))
      .pipe(
        map((): Result.Result<string, unknown> => Result.succeed(text)),
        catchError(
          (cause: unknown): Observable<Result.Result<string, unknown>> => of(Result.fail(cause)),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((result) => this.handleCopy(result));
  }

  /**
   * Shows the confirmation or reports the failure for a clipboard write result.
   * @param result Outcome of writing the text to the clipboard.
   */
  private handleCopy(result: Result.Result<string, unknown>): void {
    Result.match(result, {
      onSuccess: (text) => this.confirmCopied(text),
      onFailure: () => this.copyFailed.emit(),
    });
  }

  /**
   * Marks the text as copied and starts the reset timer.
   * @param text Text written to the clipboard.
   */
  private confirmCopied(text: string): void {
    this.copiedState.set(true);
    this.copySucceeded.emit(text);
    clearTimeout(this.resetTimer);
    this.resetTimer = setTimeout(() => this.copiedState.set(false), environment.ui.copiedReset);
  }

  /** Clears the pending confirmation timer when the host is destroyed. */
  constructor() {
    this.destroyRef.onDestroy(() => clearTimeout(this.resetTimer));
  }
}
