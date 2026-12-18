import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCopy, lucideFile, lucideShare } from '@ng-icons/lucide';
import { Store } from '@ngrx/store';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmSeparator } from '@spartan-ng/helm/separator';
import { HlmSkeleton } from '@spartan-ng/helm/skeleton';
import { HlmSpinner } from '@spartan-ng/helm/spinner';
import { CodeDisplayComponent } from '@web/shared/components/code-display/code-display.component';
import { ConfirmButtonComponent } from '@web/shared/components/confirm-button/confirm-button.component';
import { HashBlockComponent } from '@web/shared/components/hash-block/hash-block.component';
import { PageHeadingComponent } from '@web/shared/components/page-heading/page-heading.component';
import { ShortcutKbdComponent } from '@web/shared/components/shortcut-kbd/shortcut-kbd.component';
import { ToneBadgeComponent } from '@web/shared/components/tone-badge/tone-badge.component';
import { BottomBarActionsDirective } from '@web/shared/directives/bottom-bar-actions.directive';
import { CopyDirective } from '@web/shared/directives/copy.directive';
import { ShortcutDirective } from '@web/shared/directives/shortcut.directive';
import { DurationPipe } from '@web/shared/pipes/duration.pipe';
import { FileSizePipe } from '@web/shared/pipes/file-size.pipe';
import { FileTypePipe } from '@web/shared/pipes/file-type.pipe';
import { ToastService } from '@web/shared/services/toast.service';
import { formatFileSize } from '@web/shared/utils/format-file-size.util';
import { canShareText, type ShareError, shareText } from '@web/shared/utils/share-text.util';
import { withElapsed } from '@web/shared/utils/with-elapsed.util';
import { SendActions } from '@web/store/send/send.actions';
import { selectSendCode } from '@web/store/send/send.selectors';
import * as Match from 'effect/Match';
import * as Result from 'effect/Result';
import { filter, map, switchMap, take, timer } from 'rxjs';

/** Seal state shown on the file badge. */
type SealState = 'Preparing' | 'Sealed';

/** Badge tone, label and pulse for a file seal state. */
interface SealBadge {
  /** Semantic tone of the badge. */
  readonly tone: 'warning' | 'success';
  /** Text shown inside the badge. */
  readonly label: string;
  /** Whether the leading status dot pulses. */
  readonly pulse: boolean;
}

/** Exhaustive badge lookup for the file seal state. */
const SEAL_BADGES = {
  Preparing: { tone: 'warning', label: 'Preparing', pulse: true },
  Sealed: { tone: 'success', label: 'Sealed', pulse: false },
} satisfies Record<SealState, SealBadge>;

/** Placeholder digit slots shown before the code exists. */
const SKELETON_SLOTS = [0, 1, 2, 3, 4, 5] as const;

/** Placeholder word boxes shown before the code exists. */
const SKELETON_WORDS = [0, 1] as const;

/** Shows the code the receiver enters while the sender waits for a connection. */
@Component({
  selector: 'app-send-code',
  imports: [
    DatePipe,
    DurationPipe,
    FileSizePipe,
    FileTypePipe,
    NgIcon,
    BottomBarActionsDirective,
    CodeDisplayComponent,
    ConfirmButtonComponent,
    CopyDirective,
    HashBlockComponent,
    PageHeadingComponent,
    ShortcutDirective,
    ShortcutKbdComponent,
    ToneBadgeComponent,
    HlmButton,
    HlmCardImports,
    HlmSeparator,
    HlmSkeleton,
    HlmSpinner,
  ],
  providers: [provideIcons({ lucideCopy, lucideFile, lucideShare })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-4 sm:gap-6' },
  templateUrl: './send-code.component.html',
})
export class SendCodeComponent {
  /** Global store. */
  private readonly store = inject(Store);
  /** Router, used to leave the page after a cancel. */
  private readonly router = inject(Router);
  /** Tear-down scope cancelling the share stream. */
  private readonly destroyRef = inject(DestroyRef);
  /** Service showing toast notifications. */
  private readonly toast = inject(ToastService);
  /** Code, file and checksum the waiting screen shows. */
  protected readonly sendCode = this.store.selectSignal(selectSendCode);
  /** Code shared and copied, empty until the room exists. */
  protected readonly code = computed(() => this.sendCode().code);
  /** Six-digit PIN shown in the large code display. */
  protected readonly pin = computed(() => this.sendCode().pin);
  /** Two words shown beside the PIN. */
  protected readonly words = computed(() => this.sendCode().words);
  /** File being sent, or undefined while metadata loads. */
  protected readonly metadata = computed(() => this.sendCode().metadata);
  /** File checksum, or undefined while the fingerprint runs. */
  protected readonly digest = computed(() => this.sendCode().digest);
  /** Whether the browser can open the share sheet with text. */
  protected readonly canShare = canShareText(navigator);
  /** Seal state derived from the file fingerprint. */
  protected readonly sealState = computed<SealState>(() =>
    this.digest() === undefined ? 'Preparing' : 'Sealed',
  );
  /** Badge tone, label and pulse matching the file seal state. */
  protected readonly sealBadge = computed(() => SEAL_BADGES[this.sealState()]);
  /** Accessible label of the code display, spoken as digits and words. */
  protected readonly codeLabel = computed(() => `Code ${this.code().replaceAll('-', ' ')}`);
  /** Phone metadata line with the first fingerprint group once it arrives. */
  protected readonly phoneMeta = computed(() => {
    const file = this.metadata();
    if (file === undefined) return '';
    const size = formatFileSize(file.size);
    const digest = this.digest();
    if (digest === undefined) return size;
    return `${size} \u00b7 ${digest.slice(0, 8)}\u2026`;
  });
  /** Skeleton digit slot placeholders for the empty code state. */
  protected readonly skeletonSlots = SKELETON_SLOTS;
  /** Skeleton word box placeholders for the empty code state. */
  protected readonly skeletonWords = SKELETON_WORDS;
  /** Shortcut keys that copy the code. */
  protected readonly copyKeys = ['Mod', 'C'] as const;
  /** Shortcut keys that confirm a cancel. */
  protected readonly escapeKeys = ['Escape'] as const;
  /** Milliseconds elapsed since the code appeared, zero until it exists. */
  protected readonly elapsedMs = toSignal(
    toObservable(this.code).pipe(
      filter((code) => code !== ''),
      take(1),
      switchMap(() => timer(0, 1000).pipe(withElapsed(Date.now))),
      map(({ elapsedMs }) => elapsedMs),
    ),
    { initialValue: 0 },
  );

  /** Cancels the transfer and returns to the send page. */
  protected cancel(): void {
    this.store.dispatch(SendActions.disconnect());
    this.router.navigate(['/send']);
  }

  /**
   * Shows the copied toast for a successful clipboard write.
   * @param code Text written to the clipboard.
   */
  protected onCopied(code: string): void {
    this.toast.success('Code Copied', { description: code });
  }

  /** Shows the copy failure toast. */
  protected onCopyFailed(): void {
    this.toast.error('Copy Failed');
  }

  /** Opens the share sheet with the current code. */
  protected share(): void {
    shareText(navigator, this.code())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((result) => this.handleShareResult(result));
  }

  /**
   * Maps a share result to its toast.
   * @param result Share outcome to handle.
   */
  private handleShareResult(result: Result.Result<void, ShareError>): void {
    Result.match(result, {
      onSuccess: () => undefined,
      onFailure: (error) => this.showShareFailure(error),
    });
  }

  /**
   * Shows the toast matching a share failure tag.
   * @param error Why the share sheet did not complete.
   */
  private showShareFailure(error: ShareError): void {
    Match.value(error).pipe(
      Match.tag('ShareDismissed', () => undefined),
      Match.tag('ShareFailed', () => this.toast.error('Share Failed')),
      Match.exhaustive,
    );
  }
}
