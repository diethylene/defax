import { Injectable, type Signal, signal, type TemplateRef } from '@angular/core';

/** Holds the template a page wants shown in the phone bottom bar. */
@Injectable({ providedIn: 'root' })
export class BottomBarActionsService {
  /** Signal backing the registered bottom bar template. */
  private readonly templateState = signal<TemplateRef<unknown> | undefined>(undefined);
  /** Template currently registered for the bottom bar. */
  readonly template: Signal<TemplateRef<unknown> | undefined> = this.templateState.asReadonly();

  /**
   * Registers a template to show in the bottom bar.
   * @param template Template to show.
   */
  show(template: TemplateRef<unknown>): void {
    this.templateState.set(template);
  }

  /**
   * Clears the bottom bar when the given template is still the shown one.
   * @param template Template being removed.
   */
  clear(template: TemplateRef<unknown>): void {
    this.templateState.update((current) => (current === template ? undefined : current));
  }
}
