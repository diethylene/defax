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
      <circle
        class="warning-ring warning-ring-outer"
        cx="80"
        cy="80"
        r="74"
        stroke="currentColor"
        stroke-opacity="0.07"
        stroke-width="2"
      />
      <circle
        class="warning-ring warning-ring-middle"
        cx="80"
        cy="80"
        r="60"
        stroke="currentColor"
        stroke-opacity="0.11"
        stroke-width="2"
      />
      <circle
        class="warning-ring warning-ring-inner"
        cx="80"
        cy="80"
        r="46"
        stroke="currentColor"
        stroke-opacity="0.15"
        stroke-width="2"
      />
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
  styles: `
    .warning-ring {
      transform-box: fill-box;
      transform-origin: center;
    }

    .warning-ring-inner {
      --ring-delay: 0ms;
    }

    .warning-ring-middle {
      --ring-delay: 80ms;
    }

    .warning-ring-outer {
      --ring-delay: 160ms;
    }

    @keyframes ring-grow {
      from {
        opacity: 0;
        transform: scale(0.6);
      }

      to {
        opacity: 1;
        transform: scale(1);
      }
    }

    @media (prefers-reduced-motion: no-preference) {
      .warning-ring {
        animation: ring-grow 500ms ease-out var(--ring-delay) both;
      }
    }
  `,
})
export class WarningArtworkComponent {}
