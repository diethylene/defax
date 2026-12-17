import { HttpErrorResponse } from '@angular/common/http';

/**
 * Reads the response body of a failure; undefined when there was no HTTP response.
 * @param error The failure.
 * @returns The raw error body.
 */
export const httpErrorBody = (error: unknown): unknown =>
  error instanceof HttpErrorResponse ? error.error : undefined;
