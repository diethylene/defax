import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCheck, lucideCopy } from '@ng-icons/lucide';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import type { TransferReceiptView } from '@web/core/interfaces/transfer-receipt-view.interface';
import { receiptText } from '@web/core/utils/receipt-text.util';
import { HashBlockComponent } from '@web/shared/components/hash-block/hash-block.component';
import { KeyValueListComponent } from '@web/shared/components/key-value-list/key-value-list.component';
import { PageHeadingComponent } from '@web/shared/components/page-heading/page-heading.component';
import { ShortcutKbdComponent } from '@web/shared/components/shortcut-kbd/shortcut-kbd.component';
import { BottomBarActionsDirective } from '@web/shared/directives/bottom-bar-actions.directive';
import { CopyDirective } from '@web/shared/directives/copy.directive';
import { ShortcutDirective } from '@web/shared/directives/shortcut.directive';
import { ToastService } from '@web/shared/services/toast.service';

/** Receipt page body shared by the sender and receiver flows. */
@Component({
  selector: 'app-transfer-receipt',
  imports: [
    DatePipe,
    NgIcon,
    BottomBarActionsDirective,
    CopyDirective,
    HashBlockComponent,
    HlmButton,
    HlmCardImports,
    KeyValueListComponent,
    PageHeadingComponent,
    ShortcutDirective,
    ShortcutKbdComponent,
  ],
  providers: [provideIcons({ lucideCheck, lucideCopy })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-4 sm:gap-6' },
  templateUrl: './transfer-receipt.component.html',
})
export class TransferReceiptComponent {
  /** Display data of the receipt page. */
  readonly view = input.required<TransferReceiptView>();
  /** Local time the complete page opened. */
  readonly finishedAt = input.required<Date>();
  /** Emits when the user starts another transfer. */
  readonly restart = output<void>();
  /** Shortcut keys that restart the flow. */
  protected readonly restartKeys = ['Enter'] as const;
  /** Plain-text receipt written by the copy buttons. */
  protected readonly text = computed(() => receiptText(this.view(), this.finishedAt()));
  /** Service showing toast notifications. */
  private readonly toast = inject(ToastService);

  /** Emits the restart request. */
  protected onRestart(): void {
    this.restart.emit();
  }

  /** Shows the receipt copied toast. */
  protected onCopied(): void {
    this.toast.success('Receipt Copied');
  }

  /** Shows the receipt copy failure toast. */
  protected onCopyFailed(): void {
    this.toast.error("Couldn't Copy the Receipt");
  }
}
