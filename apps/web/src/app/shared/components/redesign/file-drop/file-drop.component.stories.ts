import { afterNextRender, Directive, inject, input } from '@angular/core';
import { HlmButton } from '@spartan-ng/helm/button';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { DropzoneDirective } from '../../dropzone/dropzone.directive';
import { ShortcutKbdComponent } from '../shortcut-kbd/shortcut-kbd.component';
import { FileDropComponent } from './file-drop.component';

/** Forces a drag-over state on the file drop for a story. */
@Directive({
  selector: '[storyFileDropDragOver]',
})
class StoryFileDropDragOverDirective {
  /** Drag state to force. */
  readonly storyFileDropDragOver = input<'valid' | 'invalid'>('valid');
  /** Dropzone whose store is forced. */
  private readonly dropzone = inject(DropzoneDirective, { host: true });

  /** Applies the forced drag state after the story renders. */
  constructor() {
    afterNextRender(() => {
      this.dropzone.store.setDragState(this.storyFileDropDragOver());
      this.dropzone.store.setInteraction('drag-over');
    });
  }
}

/** Forces an accepted selection on the file drop for a story. */
@Directive({
  selector: '[storyFileDropAccepted]',
})
class StoryFileDropAcceptedDirective {
  /** Dropzone whose store is forced. */
  private readonly dropzone = inject(DropzoneDirective, { host: true });
  /** File name to accept. */
  readonly storyFileDropAccepted = input.required<string>();

  /** Applies the accepted file after the story renders. */
  constructor() {
    afterNextRender(() => {
      this.dropzone.store.setFiles([
        new File([new Uint8Array(2_500_000)], this.storyFileDropAccepted(), {
          type: 'application/pdf',
        }),
      ]);
      this.dropzone.store.setInteraction('idle');
    });
  }
}

/** Default heading for the file drop stories. */
const DEFAULT_TITLE = 'Drop a File to Send It';
/** Default description for the file drop stories. */
const DEFAULT_DESCRIPTION =
  'One file at a time. It stays on this device until the receiver accepts it.';
/** Props shared by the custom story renders. */
const storyProps = {
  title: DEFAULT_TITLE,
  description: DEFAULT_DESCRIPTION,
  chooseKeys: ['Mod', 'O'],
  pasteKeys: ['Mod', 'V'],
};

/**
 * Builds the story template with optional drag directive and disabled binding.
 * @param directive Directive attribute placed on the file drop.
 * @param disabledAttribute Extra attribute binding for the disabled state.
 * @param slots Optional content projected into the title and description slots.
 * @returns Story template HTML.
 */
const storyTemplate = (directive = '', disabledAttribute = '', slots = ''): string => `
  <div class="mx-auto max-w-xl p-6">
    <app-file-drop
      #fileDrop
      ${directive}
      [title]="title"
      [description]="description"
      [noClick]="true"
      [noKeyboard]="true"
      ${disabledAttribute}
    >
      ${slots}
      <div class="flex flex-wrap items-center justify-center gap-3">
        <button hlmBtn type="button" (click)="fileDrop.dropzone.openPicker()">
          Choose File <app-shortcut-kbd [keys]="chooseKeys" />
        </button>
        <button hlmBtn variant="outline" type="button">
          Paste <app-shortcut-kbd [keys]="pasteKeys" />
        </button>
      </div>
    </app-file-drop>
  </div>
`;

/** File drop in its idle, drag-over, invalid, accepted, and disabled states. */
const meta: Meta<FileDropComponent> = {
  title: 'Redesign/FileDrop',
  component: FileDropComponent,
  tags: ['autodocs'],
  render: (args) => ({
    props: { ...args, chooseKeys: storyProps.chooseKeys, pasteKeys: storyProps.pasteKeys },
    moduleMetadata: { imports: [HlmButton, ShortcutKbdComponent] },
    template: storyTemplate(),
  }),
  args: {
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
  },
};

export default meta;
/** One file drop story. */
type Story = StoryObj<FileDropComponent>;

/** Idle file drop. */
export const Idle: Story = {};

/** File drop with a valid drag over the page. */
export const DragOver: Story = {
  render: () => ({
    props: storyProps,
    moduleMetadata: {
      imports: [HlmButton, ShortcutKbdComponent, StoryFileDropDragOverDirective],
    },
    template: storyTemplate('[storyFileDropDragOver]="\'valid\'"'),
  }),
};

/** File drop with an invalid drag over the page. */
export const Invalid: Story = {
  render: () => ({
    props: storyProps,
    moduleMetadata: {
      imports: [HlmButton, ShortcutKbdComponent, StoryFileDropDragOverDirective],
    },
    template: storyTemplate('[storyFileDropDragOver]="\'invalid\'"'),
  }),
};

/** File drop with an accepted selection. */
export const Accepted: Story = {
  render: () => ({
    props: storyProps,
    moduleMetadata: {
      imports: [HlmButton, ShortcutKbdComponent, StoryFileDropAcceptedDirective],
    },
    template: storyTemplate('storyFileDropAccepted="Quarterly Report.pdf"'),
  }),
};

/** File drop with an accepted selection whose name is long. */
export const AcceptedLongName: Story = {
  render: () => ({
    props: storyProps,
    moduleMetadata: {
      imports: [HlmButton, ShortcutKbdComponent, StoryFileDropAcceptedDirective],
    },
    template: storyTemplate(
      'storyFileDropAccepted="2qLd9ztTkeSIFlT6JZf5_Refactoring_UI_-_Complete_Package.zip"',
    ),
  }),
};

/** Disabled file drop. */
export const Disabled: Story = {
  render: () => ({
    props: storyProps,
    moduleMetadata: { imports: [HlmButton, ShortcutKbdComponent] },
    template: storyTemplate('', '[disabled]="true"'),
  }),
};

/** File drop with the heading and description supplied through slots. */
export const SlottedCopy: Story = {
  render: () => ({
    props: storyProps,
    moduleMetadata: { imports: [HlmButton, ShortcutKbdComponent] },
    template: storyTemplate(
      '',
      '',
      `<span fileDropTitle>Drop a File to Send It</span>
       <span fileDropDescription>It is fingerprinted on this device first.</span>`,
    ),
  }),
};
