import { isPlatformBrowser } from '@angular/common';
import { InjectionToken, inject, PLATFORM_ID } from '@angular/core';

/**
 * Reads whether the running browser uses macOS.
 * @returns True on macOS, false on other platforms and outside the browser.
 */
const isMacPlatform = (): boolean => {
  if (!isPlatformBrowser(inject(PLATFORM_ID))) {
    return false;
  }
  return navigator.platform.startsWith('Mac');
};

/** Whether shortcuts should use the Mac modifier symbols. */
export const MAC_PLATFORM = new InjectionToken<boolean>('MAC_PLATFORM', {
  providedIn: 'root',
  factory: isMacPlatform,
});
