import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideFile } from '@ng-icons/lucide';
import { Store } from '@ngrx/store';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmCard, HlmCardContent } from '@spartan-ng/helm/card';
import { HlmSeparator } from '@spartan-ng/helm/separator';
import { HlmSkeleton } from '@spartan-ng/helm/skeleton';
import { ShaChecksumComponent } from '@web/core/components/sha-checksum/sha-checksum.component';
import { SpinnerComponent } from '@web/core/components/spinner/spinner.component';
import { FileSizePipe } from '@web/shared/pipes/file-size.pipe';
import { FileTypePipe } from '@web/shared/pipes/file-type.pipe';
import { SendActions } from '@web/store/send/send.actions';
import { selectSendCode } from '@web/store/send/send.selectors';
import { SendCodeFieldComponent } from './send-code-field.component';

/** Shows the code the receiver enters while the sender waits for a connection. */
@Component({
  selector: 'app-send-code',
  imports: [
    DatePipe,
    FileSizePipe,
    FileTypePipe,
    NgIcon,
    SendCodeFieldComponent,
    ShaChecksumComponent,
    SpinnerComponent,
    HlmButton,
    HlmCard,
    HlmCardContent,
    HlmSeparator,
    HlmSkeleton,
  ],
  providers: [provideIcons({ lucideFile })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './send-code.component.html',
})
export class SendCodeComponent {
  /** Global store. */
  private readonly store = inject(Store);

  /** Router, used to leave the page after a cancel. */
  private readonly router = inject(Router);

  /** Code, file and checksum the waiting screen shows. */
  protected readonly sendCode = this.store.selectSignal(selectSendCode);

  /** Cancels the transfer and returns to the send page. */
  protected cancel(): void {
    this.store.dispatch(SendActions.disconnect());
    this.router.navigate(['/send']);
  }
}
