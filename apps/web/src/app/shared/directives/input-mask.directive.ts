import { Directive, input } from '@angular/core';
import type { InputMask } from '@web/shared/types/input-mask.type';

/** Directive that applies a mask to its input host's text as the user types or pastes. */
@Directive({ selector: 'input[appInputMask]' })
export class InputMaskDirective {
  /** Mask applied to the host input's text. */
  readonly appInputMask = input.required<InputMask>();
}
