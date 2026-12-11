import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Decorative warning illustration drawn in the current text colour. */
@Component({
  selector: 'app-warning-artwork',
  host: { class: 'block size-40' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg
      class="size-full"
      viewBox="0 0 160 160"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="80" cy="80" r="74" stroke="currentColor" stroke-opacity="0.07" stroke-width="2" />
      <circle cx="80" cy="80" r="60" stroke="currentColor" stroke-opacity="0.11" stroke-width="2" />
      <circle cx="80" cy="80" r="46" stroke="currentColor" stroke-opacity="0.15" stroke-width="2" />
      <polygon
        points="80,44 122,116 38,116"
        fill="currentColor"
        fill-opacity="0.12"
        stroke="currentColor"
        stroke-opacity="0.12"
        stroke-linejoin="round"
        stroke-width="14"
      />
      <path
        d="M80 68v20"
        stroke="currentColor"
        stroke-linecap="round"
        stroke-opacity="0.9"
        stroke-width="7"
      />
      <circle cx="80" cy="97" r="4" fill="currentColor" fill-opacity="0.9" />
    </svg>
  `,
})
export class WarningArtworkComponent {}
