import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { HlmKbd, HlmKbdGroup } from '@spartan-ng/helm/kbd';
import { MAC_PLATFORM } from '../../../services/mac-platform.token';

/** Key labels that differ from the literal key name, per platform. */
const KEY_LABELS: Readonly<Record<'mac' | 'other', Readonly<Record<string, string>>>> = {
  mac: { Mod: '⌘', Enter: '↵', Escape: 'Esc' },
  other: { Mod: 'Ctrl', Enter: '↵', Escape: 'Esc' },
};

/** Keyboard shortcut shown as a row of key caps. */
@Component({
  selector: 'app-shortcut-kbd',
  imports: [HlmKbd, HlmKbdGroup],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <kbd hlmKbdGroup>
      @for (key of labels(); track $index) {
        <kbd hlmKbd>{{ key }}</kbd>
      }
    </kbd>
  `,
})
export class ShortcutKbdComponent {
  /** Keys of the shortcut in display order. */
  readonly keys = input.required<readonly string[]>();
  /** Whether the running platform uses macOS modifier symbols. */
  private readonly mac = inject(MAC_PLATFORM);
  /** Key labels for the current platform. */
  protected readonly labels = computed(() =>
    this.keys().map((key) => KEY_LABELS[this.mac ? 'mac' : 'other'][key] ?? key),
  );
}
