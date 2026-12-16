import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCheck, lucideUpload, lucideX } from '@ng-icons/lucide';
import {
  HlmEmpty,
  HlmEmptyContent,
  HlmEmptyDescription,
  HlmEmptyHeader,
  HlmEmptyTitle,
} from '@spartan-ng/helm/empty';
import * as Match from 'effect/Match';
import { formatFileSize } from '../../../utils/format-file-size.util';
import { DropzoneDirective } from '../../dropzone/dropzone.directive';
import type { DragState, DropzonePhase } from '../../dropzone/dropzone.type';

/** Visual state of the drop surface. */
type DropVisual = 'idle' | 'drag-valid' | 'drag-invalid' | 'accepted' | 'disabled' | 'picker-open';

/** Base frame classes for the dashed drop surface. */
const FRAME_CLASSES =
  'file-drop relative flex min-h-[280px] w-full rounded-xl border-[1.5px] border-dashed border-border bg-card transition-[border-color,background-color] duration-150 ease-out motion-reduce:transition-none md:min-h-[340px]';

/** Frame classes for each visual state. */
const FRAME_CLASSES_BY_VISUAL = {
  idle: FRAME_CLASSES,
  'drag-valid': `${FRAME_CLASSES} border-solid border-primary bg-primary/5`,
  'drag-invalid': `${FRAME_CLASSES} border-solid border-destructive bg-destructive/5`,
  'picker-open': `${FRAME_CLASSES} border-solid border-primary`,
  disabled: `${FRAME_CLASSES} pointer-events-none opacity-50`,
  accepted: `${FRAME_CLASSES} border-solid border-success bg-success/15 ring-1 ring-inset ring-success`,
} satisfies Record<DropVisual, string>;

/**
 * Class suffix appended while the rejection flash plays.
 * @param flash Whether the rejection flash is playing.
 * @returns Class suffix for the frame.
 */
const flashSuffix = (flash: boolean): string =>
  Match.value(flash).pipe(
    Match.when(true, () => ' rejection-flash'),
    Match.orElse(() => ''),
  );

/**
 * Picks the idle visual from the selection state.
 * @param hasFiles Whether a file is selected.
 * @returns Accepted visual with a file, idle without one.
 */
const idleVisual = (hasFiles: boolean): DropVisual =>
  Match.value(hasFiles).pipe(
    Match.when(true, () => 'accepted' as const),
    Match.orElse(() => 'idle' as const),
  );

/** Visual states that show the idle copy. */
const IDLE_COPY_VISUALS: ReadonlySet<DropVisual> = new Set(['idle', 'disabled', 'picker-open']);

/** Visual states that show the drag copy. */
const DRAG_VISUALS: ReadonlySet<DropVisual> = new Set(['drag-valid', 'drag-invalid']);

/** Name of the accepted entrance animation. */
const ACCEPTED_ANIMATION_NAME = 'file-drop-accepted-in';

/** Name of the rejection flash animation. */
const REJECTION_ANIMATION_NAME = 'rejection-flash';

/** Base classes for the icon box. */
const ICON_BOX_BASE =
  'relative mb-2 flex size-10 shrink-0 items-center justify-center transition-[background-color,border-radius,color] duration-200 ease-out motion-reduce:transition-none';

/** Icon box classes for each visual state. */
const ICON_BOX_CLASSES_BY_VISUAL = {
  idle: `${ICON_BOX_BASE} rounded-[10px] bg-muted text-foreground`,
  'drag-valid': `${ICON_BOX_BASE} rounded-[10px] bg-foreground text-background`,
  'drag-invalid': `${ICON_BOX_BASE} rounded-[10px] bg-muted text-foreground`,
  'picker-open': `${ICON_BOX_BASE} rounded-[10px] bg-muted text-foreground`,
  disabled: `${ICON_BOX_BASE} rounded-[10px] bg-muted text-foreground`,
  accepted: `${ICON_BOX_BASE} rounded-[20px] bg-success text-success-foreground`,
} satisfies Record<DropVisual, string>;

/**
 * Builds the visual state from the current dropzone interaction.
 * @param phase Current dropzone phase.
 * @param dragState State of the file being dragged.
 * @param hasFiles Whether a file is selected.
 * @returns Visual state of the drop surface.
 */
const visualFor = (phase: DropzonePhase, dragState: DragState, hasFiles: boolean): DropVisual =>
  Match.value(phase).pipe(
    Match.when('drag-over', () =>
      Match.value(dragState).pipe(
        Match.when('invalid', () => 'drag-invalid' as const),
        Match.orElse(() => 'drag-valid' as const),
      ),
    ),
    Match.when('disabled', () => 'disabled' as const),
    Match.when('picker-open', () => 'picker-open' as const),
    Match.when('idle', () => idleVisual(hasFiles)),
    Match.exhaustive,
  );

/** Dashed drop surface hosting the existing dropzone directive with projected actions. */
@Component({
  selector: 'app-file-drop',
  imports: [NgIcon, HlmEmpty, HlmEmptyContent, HlmEmptyDescription, HlmEmptyHeader, HlmEmptyTitle],
  providers: [provideIcons({ lucideCheck, lucideUpload, lucideX })],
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
  styleUrl: './file-drop.component.css',
})
export class FileDropComponent {
  /** Host directive that owns the selection and interaction state. */
  readonly dropzone = inject(DropzoneDirective, { host: true });
  /** Heading shown while idle. */
  readonly title = input('Drop a File to Send It');
  /** One line of help shown while idle. */
  readonly description = input(
    'One file at a time. It stays on this device until the receiver accepts it.',
  );
  /** Heading shown while a valid drag is over the page. */
  readonly dropTitle = input('Release to Send');
  /** Help text shown while a valid drag is over the page. */
  readonly dropDescription = input('Drop it anywhere on the page.');
  /** Heading shown while an invalid drag is over the page. */
  readonly invalidTitle = input('One File at a Time');
  /** Help text shown while an invalid drag is over the page. */
  readonly invalidDescription = input('Drop a single file.');
  /** Emits the accepted file after the accepted entrance finishes. */
  readonly settled = output<File>();

  /** Whether the user prefers reduced motion, read from the injected document. */
  private readonly reducedMotion =
    inject(DOCUMENT).defaultView?.matchMedia('(prefers-reduced-motion: reduce)').matches ?? false;
  /** Whether the rejection flash is currently playing. */
  protected readonly rejectionFlash = signal(false);
  /** Current interaction with the disabled flag applied. */
  protected readonly phase = this.dropzone.phase;
  /** Current drag state inferred from the dragged data. */
  protected readonly dragState = this.dropzone.dragState;
  /** Currently selected files. */
  protected readonly files = this.dropzone.files;
  /** Rejections from the last selection, or null when clean. */
  protected readonly error = this.dropzone.error;
  /** Visual state of the drop surface. */
  protected readonly visual = computed(() =>
    visualFor(this.phase(), this.dragState(), this.files().length > 0),
  );
  /** Frame classes for the current visual state and rejection flash. */
  protected readonly frameClasses = computed(
    () => `${FRAME_CLASSES_BY_VISUAL[this.visual()]}${flashSuffix(this.rejectionFlash())}`,
  );
  /** Icon box classes for the current visual state. */
  protected readonly iconBoxClasses = computed(() => ICON_BOX_CLASSES_BY_VISUAL[this.visual()]);
  /** Whether the idle copy is showing. */
  protected readonly isIdleCopy = computed(() => IDLE_COPY_VISUALS.has(this.visual()));
  /** Whether a drag is over the page. */
  protected readonly isDragging = computed(() => DRAG_VISUALS.has(this.visual()));
  /** Whether an accepted file is showing. */
  protected readonly isAccepted = computed(() => this.visual() === 'accepted');
  /** Heading shown during a drag. */
  protected readonly dragTitle = computed(() =>
    Match.value(this.visual()).pipe(
      Match.when('drag-invalid', () => this.invalidTitle()),
      Match.orElse(() => this.dropTitle()),
    ),
  );
  /** Help text shown during a drag. */
  protected readonly dragDescription = computed(() =>
    Match.value(this.visual()).pipe(
      Match.when('drag-invalid', () => this.invalidDescription()),
      Match.orElse(() => this.dropDescription()),
    ),
  );
  /** File accepted into the drop surface, or undefined. */
  protected readonly acceptedFile = computed(() => {
    if (this.visual() !== 'accepted') return undefined;
    return this.files()[0];
  });
  /** Name of the accepted file. */
  protected readonly acceptedName = computed(() => this.acceptedFile()?.name ?? '');
  /** Formatted size of the accepted file. */
  protected readonly acceptedSize = computed(() => {
    const file = this.acceptedFile();
    if (file === undefined) return '';
    return formatFileSize(file.size);
  });

  /** Starts the rejection flash and emits settled at once under reduced motion. */
  constructor() {
    effect(() => {
      this.rejectionFlash.set(this.error() !== null);
    });
    effect(() => {
      if (!this.reducedMotion) return;
      const file = this.acceptedFile();
      if (file === undefined) return;
      this.settled.emit(file);
    });
  }

  /**
   * Ends the rejection flash when its animation finishes.
   * @param event Animation event from the frame.
   */
  protected onRejectionFlashEnd(event: AnimationEvent): void {
    if (event.animationName !== REJECTION_ANIMATION_NAME) return;
    this.rejectionFlash.set(false);
  }

  /**
   * Emits the accepted file when the accepted entrance animation finishes.
   * @param event Animation event from the accepted copy layer.
   */
  protected onAcceptedEntranceEnd(event: AnimationEvent): void {
    if (event.animationName !== ACCEPTED_ANIMATION_NAME) return;
    const file = this.acceptedFile();
    if (file === undefined) return;
    this.settled.emit(file);
  }
}
