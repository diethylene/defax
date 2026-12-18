import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideClipboard } from '@ng-icons/lucide';
import { Store } from '@ngrx/store';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmCard } from '@spartan-ng/helm/card';
import type { DropzoneResult } from '@web/shared/components/dropzone/dropzone.interface';
import type { DragState, DropzonePhase } from '@web/shared/components/dropzone/dropzone.type';
import { FileDropComponent } from '@web/shared/components/file-drop/file-drop.component';
import { PageHeadingComponent } from '@web/shared/components/page-heading/page-heading.component';
import { ShortcutKbdComponent } from '@web/shared/components/shortcut-kbd/shortcut-kbd.component';
import type { StepItem } from '@web/shared/components/step-list/step-item.interface';
import { StepListComponent } from '@web/shared/components/step-list/step-list.component';
import { ShortcutDirective } from '@web/shared/directives/shortcut.directive';
import { ToastService } from '@web/shared/services/toast.service';
import type { ClipboardReadError } from '@web/shared/types/clipboard-read-error.type';
import { SendActions } from '@web/store/send/send.actions';
import * as Match from 'effect/Match';
import { dropRejectionCopy } from './drop-rejection-copy.mapping';

/** Drag state reflected on the app frame around the page. */
type PageDrag = 'valid' | 'invalid' | undefined;

/**
 * Builds the app-frame drag state from the dropzone interaction.
 * @param phase Current dropzone phase.
 * @param dragState State of the file being dragged.
 * @returns Frame drag state, or undefined when no drag is over the page.
 */
const pageDragFor = (phase: DropzonePhase, dragState: DragState): PageDrag =>
  Match.value(phase).pipe(
    Match.when('drag-over', () =>
      Match.value(dragState).pipe(
        Match.when('invalid', () => 'invalid' as const),
        Match.orElse(() => 'valid' as const),
      ),
    ),
    Match.orElse(() => undefined),
  );

/** Toast title for each reason reading the clipboard fails. */
const pasteErrorCopy = {
  ClipboardDenied: 'Clipboard Access Denied',
  ClipboardEmpty: 'No File on the Clipboard',
} satisfies Record<ClipboardReadError['_tag'], string>;

/**
 * Builds the inline rejection copy for a selection result.
 * @param result Files the dropzone accepted or rejected.
 * @returns Copy for the first rejection when nothing was accepted, or undefined.
 */
const rejectionCopyOf = (result: DropzoneResult): string | undefined => {
  if (result.accepted.length > 0) return undefined;
  const reason = result.rejected[0]?.reasons[0];
  if (reason === undefined) return undefined;
  return dropRejectionCopy[reason];
};

/** Asks the user to choose a file and starts the send. */
@Component({
  selector: 'app-send-idle',
  imports: [
    FileDropComponent,
    PageHeadingComponent,
    HlmButton,
    HlmCard,
    NgIcon,
    ShortcutDirective,
    ShortcutKbdComponent,
    StepListComponent,
  ],
  providers: [provideIcons({ lucideClipboard })],
  host: {
    class: 'flex flex-col gap-4 sm:gap-6',
    '[attr.data-page-drag]': 'pageDrag()',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './send-idle.component.html',
})
export class SendIdleComponent {
  /** Global store. */
  private readonly store = inject(Store);
  /** Service showing toast notifications. */
  private readonly toast = inject(ToastService);
  /** Drop surface whose dropzone reads images from the clipboard. */
  private readonly fileDrop = viewChild(FileDropComponent);
  /** Inline copy shown after a selection with no accepted file. */
  protected readonly rejection = signal<string | undefined>(undefined);
  /** Whether the browser can read an image from the clipboard. */
  protected readonly canReadClipboard = computed(
    () => this.fileDrop()?.dropzone.canReadClipboard ?? false,
  );
  /** Drag state bound to the app frame while a file is dragged over the page. */
  protected readonly pageDrag = computed(() => {
    const fileDrop = this.fileDrop();
    if (fileDrop === undefined) return undefined;
    return pageDragFor(fileDrop.dropzone.phase(), fileDrop.dropzone.dragState());
  });
  /** Shortcut keys that open the file picker. */
  protected readonly chooseKeys = ['Mod', 'O'] as const;
  /** Shortcut keys that paste from the clipboard. */
  protected readonly pasteKeys = ['Mod', 'V'] as const;
  /** Numbered steps shown under the drop surface. */
  protected readonly steps: readonly StepItem[] = [
    {
      title: 'Fingerprint Your File',
      description: 'Add a file. Its fingerprint is made on this device.',
      hint: 'Add Your File Now',
    },
    {
      title: 'Share a One-Time Code',
      description: 'Six digits and two words.',
      hint: '6 Digits, 2 Words',
    },
    {
      title: 'Compare, Then Stream',
      description: 'Check both devices show the same 6 digits.',
      hint: 'Match 6 Digits',
    },
  ];

  /**
   * Remembers any rejection copy for the last selection.
   * @param result Files the dropzone accepted or rejected.
   */
  protected onFilesChange(result: DropzoneResult): void {
    this.rejection.set(rejectionCopyOf(result));
  }

  /**
   * Starts the send with the file accepted by the drop surface.
   * @param file File accepted by the drop surface.
   */
  protected onSettled(file: File): void {
    this.store.dispatch(SendActions.fileSelected({ file }));
  }

  /**
   * Shows the toast matching a clipboard read failure.
   * @param error Why the clipboard read failed.
   */
  protected onPasteFailed(error: ClipboardReadError): void {
    this.toast.error(pasteErrorCopy[error._tag]);
  }

  /** Opens the file picker from the Choose File button or its shortcut. */
  protected chooseFile(): void {
    this.fileDrop()?.dropzone.openPicker();
  }

  /** Reads an image from the clipboard. */
  protected pasteFromClipboard(): void {
    this.fileDrop()?.dropzone.pasteFromClipboard();
  }
}
