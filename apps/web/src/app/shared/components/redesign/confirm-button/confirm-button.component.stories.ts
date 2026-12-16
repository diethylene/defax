import { afterNextRender, Directive, ElementRef, inject } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { ConfirmButtonComponent } from './confirm-button.component';

/** Arms the confirm button once after the story renders. */
@Directive({
  selector: '[storyConfirmArmed]',
})
class StoryConfirmArmedDirective {
  /** Host element that contains the button. */
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Clicks the inner button once so the long confirm window keeps it armed. */
  constructor() {
    afterNextRender(() => {
      const button = this.host.nativeElement.querySelector('button');
      if (button instanceof HTMLButtonElement) button.click();
    });
  }
}

/** Confirm button in its idle, shortcut, and armed states. */
const meta: Meta<ConfirmButtonComponent> = {
  title: 'Redesign/ConfirmButton',
  component: ConfirmButtonComponent,
  tags: ['autodocs'],
  render: (args) => ({
    props: args,
    template: '<div class="p-4"><app-confirm-button [label]="label" [keys]="keys" /></div>',
  }),
  args: {
    label: 'Cancel',
    keys: [],
  },
};

export default meta;
/** One confirm button story. */
type Story = StoryObj<ConfirmButtonComponent>;

/** Idle confirm button with a plain label. */
export const Default: Story = {};

/** Confirm button with the Escape shortcut shown beside its label. */
export const WithShortcut: Story = {
  args: { label: 'Cancel Transfer', keys: ['Escape'] },
};

/** Confirm button armed after render and kept armed by a long confirm window. */
export const Armed: Story = {
  render: () => ({
    moduleMetadata: { imports: [StoryConfirmArmedDirective] },
    props: { keys: ['Escape'] },
    template:
      '<div class="p-4"><app-confirm-button storyConfirmArmed label="Cancel" [keys]="keys" [confirmWindow]="60000" /></div>',
  }),
};
