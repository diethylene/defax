import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { HlmToaster } from '@spartan-ng/helm/sonner';
import { NavbarComponent } from './core/components/navbar/navbar.component';
import { StatusBarComponent } from './core/components/status-bar/status-bar.component';
import { KeyboardPaddingDirective } from './shared/directives/keyboard-padding.directive';

/** Root component hosting the router, navbar, status bar and toasts. */
@Component({
  imports: [
    RouterOutlet,
    NavbarComponent,
    StatusBarComponent,
    // The class, not HlmToasterImports: @defer only splits off a directly imported class.
    HlmToaster,
    KeyboardPaddingDirective,
  ],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {}
