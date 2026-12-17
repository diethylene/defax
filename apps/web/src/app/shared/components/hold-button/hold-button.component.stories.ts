import { afterNextRender, DestroyRef, Directive, ElementRef, inject } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { HoldButtonComponent } from './hold-button.component';

/** Forced filling state for the filling story. */
@Directive({
  selector: '[storyHoldFilling]',
})
class StoryHoldFillingDirective {
  /** Button whose fill is forced on. */
  private readonly button = inject(HoldButtonComponent);

  /** Starts the hold fill once the story renders. */
  constructor() {
    afterNextRender(() => this.button.store.begin());
  }
}

/** Forced success state for the complete story. */
@Directive({
  selector: '[storyHoldComplete]',
})
class StoryHoldCompleteDirective {
  /** Button whose success state is forced. */
  private readonly button = inject(HoldButtonComponent);

  /** Completes a hold once the story renders. */
  constructor() {
    afterNextRender(() => {
      this.button.store.begin();
      this.button.store.complete();
    });
  }
}

/** Keeps the assistive confirmation armed for the armed story. */
@Directive({
  selector: '[storyHoldArmed]',
})
class StoryHoldArmedDirective {
  /** Host element that contains the button. */
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  /** Stops the re-arm timer when the story leaves the page. */
  private readonly destroyRef = inject(DestroyRef);

  /** Arms the button after render and re-arms it after the confirm window expires. */
  constructor() {
    const arm = (): void => {
      const button = this.host.nativeElement.querySelector('button');
      if (button instanceof HTMLButtonElement) button.click();
    };
    afterNextRender(arm);
    const rearm = setInterval(arm, 3100);
    this.destroyRef.onDestroy(() => clearInterval(rearm));
  }
}

/** Hold button in its idle, filling, complete, armed, disabled, and pending states. */
const meta: Meta<HoldButtonComponent> = {
  title: 'Redesign/HoldButton',
  component: HoldButtonComponent,
  tags: ['autodocs'],
  render: (args) => ({
    props: args,
    template:
      '<div class="p-4"><app-hold-button [label]="label" [duration]="duration" [successDuration]="successDuration" [keys]="keys" [disabled]="disabled" [pending]="pending" /></div>',
  }),
  args: {
    label: 'Hold to Accept',
    duration: 800,
    successDuration: 1500,
    keys: ['Enter'],
    disabled: false,
    pending: false,
  },
};

export default meta;
/** One hold button story. */
type Story = StoryObj<HoldButtonComponent>;

/** Idle hold button. */
export const Idle: Story = {};

/** Hold button with the fill forced on. */
export const Filling: Story = {
  render: () => ({
    moduleMetadata: { imports: [StoryHoldFillingDirective] },
    template: '<div class="p-4"><app-hold-button storyHoldFilling label="Hold to Accept" /></div>',
  }),
};

/** Hold button showing the success state after a completed hold. */
export const Complete: Story = {
  render: () => ({
    moduleMetadata: { imports: [StoryHoldCompleteDirective] },
    template: '<div class="p-4"><app-hold-button storyHoldComplete label="Hold to Accept" /></div>',
  }),
};

/** Hold button after an assistive technology activation armed the confirmation. */
export const ArmedFallback: Story = {
  render: () => ({
    moduleMetadata: { imports: [StoryHoldArmedDirective] },
    template: '<div class="p-4"><app-hold-button storyHoldArmed label="Hold to Accept" /></div>',
  }),
};

/** Disabled hold button. */
export const Disabled: Story = { args: { disabled: true } };

/** Hold button waiting before the hold can start. */
export const Pending: Story = { args: { pending: true } };
