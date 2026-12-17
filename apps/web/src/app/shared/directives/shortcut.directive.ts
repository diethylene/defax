import { DOCUMENT } from '@angular/common';
import { Directive, ElementRef, inject, input } from '@angular/core';
import { MAC_PLATFORM } from '../services/mac-platform.token';
import { matchesShortcut } from '../utils/matches-shortcut.util';

/** Clicks its host when a matching key combination is pressed anywhere on the page. */
@Directive({
  selector: '[appShortcut]',
  host: {
    '(document:keydown)': 'onKeydown($event)',
  },
})
export class ShortcutDirective {
  /** Shortcut key names that trigger a click on the host. */
  readonly appShortcut = input.required<readonly string[]>();
  /** Whether a text selection on the page suppresses the shortcut. */
  readonly shortcutYieldsToSelection = input(false);

  /** Whether the running platform uses macOS modifiers. */
  private readonly mac = inject(MAC_PLATFORM);
  /** Host element clicked when the shortcut matches. */
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  /** Document providing the text selection state. */
  private readonly document = inject(DOCUMENT);

  /**
   * Clicks the host when a document keydown matches the shortcut.
   * @param event Document keydown event.
   */
  onKeydown(event: KeyboardEvent): void {
    if (!this.triggers(event)) return;
    event.preventDefault();
    this.host.nativeElement.click();
  }

  /**
   * Decides whether a keydown event should trigger the host click.
   * @param event Document keydown event.
   * @returns Whether the event matches an active shortcut on a rendered, enabled host.
   */
  private triggers(event: KeyboardEvent): boolean {
    return (
      !event.repeat &&
      !event.isComposing &&
      this.hostVisible() &&
      !this.hostDisabled() &&
      !this.selectionBlocks() &&
      matchesShortcut(event, this.appShortcut(), this.mac)
    );
  }

  /**
   * Reads whether the host is rendered on the page.
   * @returns Whether the host has client rects.
   */
  private hostVisible(): boolean {
    return this.host.nativeElement.getClientRects().length > 0;
  }

  /**
   * Reads whether the host is disabled natively or through ARIA.
   * @returns Whether the host cannot be activated.
   */
  private hostDisabled(): boolean {
    const host = this.host.nativeElement;
    return host.matches(':disabled') || host.getAttribute('aria-disabled') === 'true';
  }

  /**
   * Reads whether the shortcut must yield to a text selection.
   * @returns Whether a non-collapsed selection blocks the shortcut.
   */
  private selectionBlocks(): boolean {
    if (!this.shortcutYieldsToSelection()) return false;
    const selection = this.document.getSelection();
    return selection !== null && !selection.isCollapsed;
  }
}
