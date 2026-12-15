import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Health } from '@contract/health/health.model';
import { apiEnvelopeOf } from '@contract/http/api-envelope.model';
import { pipe } from 'effect/Function';
import * as Result from 'effect/Result';
import * as Schema from 'effect/Schema';
import { catchError, map, type Observable, of, timeout } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  type HealthApiError,
  HealthRequestFailed,
  HealthWireError,
} from './health-api-errors.model';

/** Envelope the health endpoint returns on success. */
const HealthEnvelope = apiEnvelopeOf(Health);

/**
 * Reads the response body of a failure; undefined when there was no HTTP response.
 * @param error The failure.
 * @returns The raw error body.
 */
const bodyOf = (error: unknown): unknown =>
  error instanceof HttpErrorResponse ? error.error : undefined;

/**
 * Decodes a successful body into the health report.
 * @param body Raw response body.
 * @returns The health report, or a request failure when the body does not match the envelope.
 */
const decodeHealth = (body: unknown): Result.Result<Health, HealthApiError> =>
  pipe(
    Schema.decodeUnknownResult(HealthEnvelope)(body),
    Result.map((envelope) => envelope.data),
    Result.mapError((cause) => new HealthRequestFailed({ cause })),
  );

/**
 * Decodes an HTTP failure into the wire problem, or a request failure.
 * @param error The HTTP error (or timeout) that ended the call.
 * @returns A failed Result carrying the decoded failure.
 */
const decodeFailure = (error: unknown): Result.Result<never, HealthApiError> =>
  pipe(
    Schema.decodeUnknownResult(HealthWireError)(bodyOf(error)),
    Result.match({
      onSuccess: (problem) => Result.fail(problem),
      onFailure: () => Result.fail(new HealthRequestFailed({ cause: error })),
    }),
  );

/** Typed access to the health endpoint; every response is decoded with the shared schemas. */
@Injectable({ providedIn: 'root' })
export class HealthApiService {
  /** Angular HTTP client. */
  private readonly http = inject(HttpClient);

  /**
   * Reads the API health report; never retries, since the next poll is the retry.
   * @param baseUrl API origin; an empty string means same-origin relative paths.
   * @returns The health report or a typed failure; never errors.
   */
  getHealth(baseUrl: string): Observable<Result.Result<Health, HealthApiError>> {
    return this.http.get<unknown>(`${baseUrl}/api/health`).pipe(
      timeout(environment.timeouts.request),
      map(decodeHealth),
      catchError((error: unknown) => of(decodeFailure(error))),
    );
  }
}
