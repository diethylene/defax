import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmCard, HlmCardContent } from '@spartan-ng/helm/card';
import * as Match from 'effect/Match';
import { WarningArtworkComponent } from '../../../../shared/components/warning-artwork/warning-artwork.component';
import type { TransferMode } from '../../../interfaces/transfer.interface';
import type { TransferErrorCopy } from '../../../interfaces/transfer-error-copy.interface';
import { PageShellComponent } from '../../page-shell/page-shell.component';

/** Subheading shown per transfer direction. */
const subheadingFor = Match.type<TransferMode>().pipe(
  Match.when('send', () => "Your file wasn't sent."),
  Match.when('receive', () => "The file wasn't received."),
  Match.exhaustive,
);

/** Failure screen with the error, its detail and a start-over action. */
@Component({
  selector: 'app-transfer-failed',
  imports: [PageShellComponent, WarningArtworkComponent, HlmButton, HlmCard, HlmCardContent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './transfer-failed.component.html',
})
export class TransferFailedComponent {
  /** Direction of the failed transfer. */
  readonly mode = input.required<TransferMode>();
  /** Text for the failure that stopped the transfer. */
  readonly error = input.required<TransferErrorCopy>();
  /** Emits when the user asks to start over. */
  readonly restart = output<void>();

  /** Supporting line for the current direction. */
  protected readonly subheading = computed(() => subheadingFor(this.mode()));
}
