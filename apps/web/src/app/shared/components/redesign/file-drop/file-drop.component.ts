import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideUpload } from '@ng-icons/lucide';
import {
  HlmEmpty,
  HlmEmptyContent,
  HlmEmptyDescription,
  HlmEmptyHeader,
  HlmEmptyMedia,
  HlmEmptyTitle,
} from '@spartan-ng/helm/empty';
import * as Match from 'effect/Match';
import { DropzoneDirective } from '../../dropzone/dropzone.directive';
import type { DragState, DropzonePhase } from '../../dropzone/dropzone.type';

/** Base frame classes for the dashed drop surface. */
const FRAME_CLASSES =
  'flex min-h-[280px] w-full rounded-xl border-[1.5px] border-dashed border-border bg-card transition-[border-color,background-color] duration-150 ease-out motion-reduce:transition-none md:min-h-[340px]';

/**
 * Builds the frame classes for the current interaction.
 * @param phase Current dropzone phase.
 * @param dragState State of the file being dragged.
 * @returns Class list for the frame.
 */
const frameClassesFor = (phase: DropzonePhase, dragState: DragState): string =>
  Match.value(phase).pipe(
    Match.when('disabled', () => `${FRAME_CLASSES} pointer-events-none opacity-50`),
    Match.when('drag-over', () =>
      Match.value(dragState).pipe(
        Match.when(
          'invalid',
          () => `${FRAME_CLASSES} border-solid border-destructive bg-destructive/5`,
        ),
        Match.orElse(() => `${FRAME_CLASSES} border-solid border-primary bg-primary/5`),
      ),
    ),
    Match.when('picker-open', () => `${FRAME_CLASSES} border-solid border-primary`),
    Match.when('idle', () => FRAME_CLASSES),
    Match.exhaustive,
  );

/** Dashed drop surface hosting the existing dropzone directive with projected actions. */
@Component({
  selector: 'app-file-drop',
  imports: [
    NgIcon,
    HlmEmpty,
    HlmEmptyContent,
    HlmEmptyDescription,
    HlmEmptyHeader,
    HlmEmptyMedia,
    HlmEmptyTitle,
  ],
  providers: [provideIcons({ lucideUpload })],
  hostDirectives: [
    {
      directive: DropzoneDirective,
      inputs: [
        'accept',
        'multiple',
        'maxFiles',
        'maxFileSize',
        'minFileSize',
        'maxTotalSize',
        'validator',
        'rejectionMode',
        'noClick',
        'noKeyboard',
        'disabled',
        'dropTarget',
        'acceptPaste',
      ],
      outputs: ['filesChange', 'dragStateChange', 'pickerStateChange', 'pasteFailed'],
    },
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './file-drop.component.html',
})
export class FileDropComponent {
  /** Host directive that owns the selection and interaction state. */
  readonly dropzone = inject(DropzoneDirective, { host: true });
  /** Heading shown in the drop surface. */
  readonly title = input('Drop a File to Send It');
  /** One line of help shown under the heading. */
  readonly description = input(
    'One file at a time. It stays on this device until the receiver accepts it.',
  );

  /** Current interaction with the disabled flag applied. */
  protected readonly phase = this.dropzone.phase;
  /** Current drag state inferred from the dragged data. */
  protected readonly dragState = this.dropzone.dragState;
  /** Frame classes for the current interaction. */
  protected readonly frameClasses = computed(() => frameClassesFor(this.phase(), this.dragState()));
}
