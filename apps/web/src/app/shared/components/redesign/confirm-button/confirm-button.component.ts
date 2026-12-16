import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { HlmButton } from '@spartan-ng/helm/button';
import { ConfirmPressDirective } from '../../../directives/confirm-press.directive';
import { ShortcutDirective } from '../../../directives/shortcut.directive';
import { ShortcutKbdComponent } from '../shortcut-kbd/shortcut-kbd.component';

/** Outline button that needs a second press within a window before it confirms. */
@Component({
  selector: 'app-confirm-button',
  imports: [HlmButton, ShortcutDirective, ShortcutKbdComponent],
  hostDirectives: [
    { directive: ConfirmPressDirective, inputs: ['confirmWindow'], outputs: ['confirmed'] },
  ],
  host: { class: 'inline-flex' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './confirm-button.component.html',
})
export class ConfirmButtonComponent {
  /** Text shown before the first press. */
  readonly label = input.required<string>();
  /** Shortcut keys that press the button; empty for none. */
  readonly keys = input<readonly string[]>([]);
  /** Text shown once the button is armed. */
  protected readonly confirmLabel = 'Confirm';
  /** Arm-then-confirm state shared with the host directive. */
  private readonly confirmPress = inject(ConfirmPressDirective, { host: true });
  /** Whether the next press confirms. */
  protected readonly armed = this.confirmPress.armed;

  /** Arms the button, or confirms when already armed. */
  protected press(): void {
    this.confirmPress.press();
  }
}
