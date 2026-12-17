import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Page heading with a title and a projected description. */
@Component({
  selector: 'app-page-heading',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <header class="flex flex-col gap-1.5">
      <h1 class="text-2xl font-semibold leading-tight tracking-tight sm:text-3xl">
        {{ heading() }}
      </h1>
      <p
        class="max-w-[600px] text-sm leading-normal text-muted-foreground sm:text-[15px] sm:leading-relaxed"
      >
        <ng-content />
      </p>
    </header>
  `,
})
export class PageHeadingComponent {
  /** Heading text shown as the page title. */
  readonly heading = input.required<string>();
}
