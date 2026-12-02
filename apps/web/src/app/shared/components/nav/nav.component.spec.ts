import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideIcons } from '@ng-icons/core';
import { lucideDownload, lucideUpload } from '@ng-icons/lucide';
import { describe, expect, it, vi } from 'vitest';
import { NavComponent } from './nav.component';
import type { NavItem } from './nav-item.interface';

/** Links shared by the nav tests. */
const items: NavItem[] = [
  { label: 'Send', route: '/send', icon: 'lucideUpload' },
  { label: 'Receive', route: '/receive', icon: 'lucideDownload' },
];

/** One item that acts instead of navigating, next to one that links. */
const mixedItems: NavItem[] = [
  { label: 'Send', route: '/send', icon: 'lucideUpload', action: () => undefined },
  { label: 'Receive', route: '/receive', icon: 'lucideDownload' },
];

describe('NavComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NavComponent],
      providers: [provideRouter([]), provideIcons({ lucideUpload, lucideDownload })],
    }).compileComponents();
  });

  /**
   * Renders the nav for one active route.
   * @param activeRoute Route the nav should treat as current.
   * @param list Items the nav renders.
   * @returns Rendered host element.
   */
  const render = (activeRoute: string, list: NavItem[] = items): HTMLElement => {
    const fixture = TestBed.createComponent(NavComponent);
    fixture.componentRef.setInput('items', list);
    fixture.componentRef.setInput('activeRoute', activeRoute);
    fixture.detectChanges();
    return fixture.nativeElement;
  };

  describe('success', () => {
    it('renders a link per item', () => {
      const element = render('/send');
      expect(element.querySelectorAll('a').length).toBe(2);
    });

    it('marks the active item with aria-current and the muted pill', () => {
      const element = render('/send');
      const active = element.querySelector('a[aria-current="page"]');
      expect(active?.textContent).toContain('Send');
      expect(active?.className).toContain('bg-muted');
    });

    it('renders a button for an item with an action', () => {
      const element = render('/send', mixedItems);
      const button = element.querySelector('button');
      expect(button?.textContent).toContain('Send');
      expect(button?.className).toContain('cursor-pointer');
    });

    it('runs the action when the button is clicked', () => {
      const run = vi.fn();
      const element = render('/', [{ label: 'Send', route: '/send', action: run }]);
      element.querySelector<HTMLButtonElement>('button')?.click();
      expect(run).toHaveBeenCalledOnce();
    });
  });

  describe('invariants', () => {
    it('clears active state when no route matches', () => {
      const element = render('/unknown');
      expect(element.querySelector('a[aria-current="page"]')).toBeNull();
    });

    it('keeps an item without an action as a link', () => {
      const element = render('/receive', mixedItems);
      const link = element.querySelector('a');
      expect(link?.textContent).toContain('Receive');
      expect(element.querySelectorAll('button').length).toBe(1);
    });
  });
});
