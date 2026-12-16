import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCheck } from '@ng-icons/lucide';
import { HlmAlert, HlmAlertDescription, HlmAlertTitle } from '@spartan-ng/helm/alert';
import { HlmCardImports } from '@spartan-ng/helm/card';
import type { VerifyView } from '@web/core/interfaces/verify-view.interface';
import { CodeDisplayComponent } from '@web/shared/components/redesign/code-display/code-display.component';
import { ToneBadgeComponent } from '@web/shared/components/redesign/tone-badge/tone-badge.component';

/** Verification Number card shared by the receive and send verify screens. */
@Component({
  selector: 'app-verification-card',
  imports: [
    CodeDisplayComponent,
    HlmAlert,
    HlmAlertDescription,
    HlmAlertTitle,
    HlmCardImports,
    NgIcon,
    ToneBadgeComponent,
  ],
  providers: [provideIcons({ lucideCheck })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './verification-card.component.html',
})
export class VerificationCardComponent {
  /** Display data of the verify step. */
  readonly view = input.required<VerifyView>();
  /** Description shown under the title on desktop. */
  readonly description = input.required<string>();
  /** Note shown under the digits on phones. */
  readonly phoneNote = input.required<string>();
}
