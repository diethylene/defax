import { DestroyRef, Directive, inject, TemplateRef } from '@angular/core';
import { BottomBarActionsService } from '../services/bottom-bar-actions.service';

/** Registers its template for the phone bottom bar while it is alive. */
@Directive({
  selector: 'ng-template[appBottomBarActions]',
})
export class BottomBarActionsDirective {
  /** Template registered for the bottom bar. */
  private readonly template = inject<TemplateRef<unknown>>(TemplateRef);
  /** Service holding the bottom bar template. */
  private readonly actions = inject(BottomBarActionsService);
  /** Tear-down scope that clears the template on destroy. */
  private readonly destroyRef = inject(DestroyRef);

  /** Registers the template for the bottom bar and clears it on destroy. */
  constructor() {
    this.actions.show(this.template);
    this.destroyRef.onDestroy(() => this.actions.clear(this.template));
  }
}
