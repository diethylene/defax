import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { HlmToaster } from '@spartan-ng/helm/sonner';
import { AppHeaderComponent } from './core/components/app-header/app-header.component';
import { KeepFocusVisibleDirective } from './shared/directives/keep-focus-visible.directive';
import { KeyboardPaddingDirective } from './shared/directives/keyboard-padding.directive';

/** Root component hosting the router, header and toasts. */
@Component({
  imports: [
    RouterOutlet,
    AppHeaderComponent,
    // The class, not HlmToasterImports: @defer only splits off a directly imported class.
    HlmToaster,
    KeepFocusVisibleDirective,
    KeyboardPaddingDirective,
  ],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {}
