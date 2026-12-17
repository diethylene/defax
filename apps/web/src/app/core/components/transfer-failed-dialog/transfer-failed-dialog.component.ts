import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCircleAlert } from '@ng-icons/lucide';
import { HlmAlert, HlmAlertDescription, HlmAlertTitle } from '@spartan-ng/helm/alert';
import {
  HlmAlertDialog,
  HlmAlertDialogAction,
  HlmAlertDialogContent,
  HlmAlertDialogDescription,
  HlmAlertDialogFooter,
  HlmAlertDialogHeader,
  HlmAlertDialogPortal,
  HlmAlertDialogTitle,
} from '@spartan-ng/helm/alert-dialog';
import type { TransferMode } from '@web/core/interfaces/transfer.interface';
import type { TransferErrorCopy } from '@web/core/interfaces/transfer-error-copy.interface';
import { ShortcutKbdComponent } from '@web/shared/components/shortcut-kbd/shortcut-kbd.component';
import { WarningArtworkComponent } from '@web/shared/components/warning-artwork/warning-artwork.component';
import * as Match from 'effect/Match';

/** Subheading shown per transfer direction. */
const subheadingFor = Match.type<TransferMode>().pipe(
  Match.when('send', () => "Your file wasn't sent."),
  Match.when('receive', () => "The file wasn't received."),
  Match.exhaustive,
);

/** Blocking dialog shown when a transfer fails. */
@Component({
  selector: 'app-transfer-failed-dialog',
  imports: [
    HlmAlert,
    HlmAlertDescription,
    HlmAlertDialog,
    HlmAlertDialogAction,
    HlmAlertDialogContent,
    HlmAlertDialogDescription,
    HlmAlertDialogFooter,
    HlmAlertDialogHeader,
    HlmAlertDialogPortal,
    HlmAlertDialogTitle,
    HlmAlertTitle,
    NgIcon,
    ShortcutKbdComponent,
    WarningArtworkComponent,
  ],
  providers: [provideIcons({ lucideCircleAlert })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './transfer-failed-dialog.component.html',
})
export class TransferFailedDialogComponent {
  /** Direction of the failed transfer. */
  readonly mode = input.required<TransferMode>();
  /** Text for the failure that stopped the transfer. */
  readonly error = input.required<TransferErrorCopy>();
  /** Emits when the user asks to start over. */
  readonly restart = output<void>();

  /** Supporting line for the current direction. */
  protected readonly subheading = computed(() => subheadingFor(this.mode()));
}
