import { Injectable, type Type } from '@angular/core';
import type { ExternalToast } from '@spartan-ng/brain/sonner';
import { defer, from, map, shareReplay, take } from 'rxjs';

/** Shows toasts through sonner, loading its chunk on the first call. */
@Injectable({ providedIn: 'root' })
export class ToastService {
  /** Sonner toast API, shared across calls so they run in call order. */
  private readonly toast$ = defer(() => from(import('@spartan-ng/brain/sonner'))).pipe(
    map((module) => module.toast),
    shareReplay(1),
  );

  /**
   * Shows a success toast.
   * @param message Toast message.
   * @param data Optional sonner toast options.
   */
  success(message: string, data?: ExternalToast): void {
    this.toast$.pipe(take(1)).subscribe((toast) => toast.success(message, data));
  }

  /**
   * Shows a warning toast.
   * @param message Toast message.
   * @param data Optional sonner toast options.
   */
  warning(message: string, data?: ExternalToast): void {
    this.toast$.pipe(take(1)).subscribe((toast) => toast.warning(message, data));
  }

  /**
   * Shows an error toast.
   * @param message Toast message.
   * @param data Optional sonner toast options.
   */
  error(message: string, data?: ExternalToast): void {
    this.toast$.pipe(take(1)).subscribe((toast) => toast.error(message, data));
  }

  /**
   * Shows a custom component toast.
   * @param component Component to render inside the toast.
   * @param data Optional sonner toast options.
   */
  custom<T>(component: Type<T>, data?: ExternalToast): void {
    this.toast$.pipe(take(1)).subscribe((toast) => toast.custom(component, data));
  }

  /**
   * Dismisses a toast by id.
   * @param id Identifier of the toast to dismiss.
   */
  dismiss(id: string | number): void {
    this.toast$.pipe(take(1)).subscribe((toast) => toast.dismiss(id));
  }
}
