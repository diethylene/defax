import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { HlmCard, HlmCardDescription, HlmCardTitle } from '@spartan-ng/helm/card';

/** Card with an icon, a title and one line of copy. */
@Component({
  selector: 'app-info-card',
  imports: [NgIcon, HlmCard, HlmCardTitle, HlmCardDescription],
  host: { class: 'block w-full' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div hlmCard class="flex flex-row items-start gap-3 p-4">
      <ng-icon [name]="icon()" size="16px" class="mt-0.5 shrink-0 text-muted-foreground" />
      <div class="min-w-0 flex-1">
        <h3 hlmCardTitle>{{ title() }}</h3>
        <p hlmCardDescription class="mt-1">{{ description() }}</p>
      </div>
    </div>
  `,
})
export class InfoCardComponent {
  /** Card title. */
  readonly title = input.required<string>();
  /** Card body. */
  readonly description = input.required<string>();
  /** ng-icons name; the parent provides the icon with provideIcons. */
  readonly icon = input.required<string>();
}
