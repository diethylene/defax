import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Page heading with a title and a projected description. */
@Component({
  selector: 'app-page-heading',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  templateUrl: './page-heading.component.html',
})
export class PageHeadingComponent {
  /** Heading text shown as the page title. */
  readonly heading = input.required<string>();
}
