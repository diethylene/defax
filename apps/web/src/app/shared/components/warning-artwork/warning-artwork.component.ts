import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Decorative warning illustration drawn in the current text colour. */
@Component({
  selector: 'app-warning-artwork',
  host: { class: 'block size-40' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './warning-artwork.component.html',
  styleUrl: './warning-artwork.component.css',
})
export class WarningArtworkComponent {}
