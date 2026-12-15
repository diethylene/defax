import { ProblemDetails } from '@contract/http/problem-details.model';
import * as Data from 'effect/Data';

/** The API writes every failure as problem details, so that is the wire error body. */
export const HealthWireError = ProblemDetails;

/** A decoded failure body returned by the health endpoint. */
export type HealthWireError = typeof HealthWireError.Type;

/** The request never produced a usable response (network down, timeout, or a body that failed decoding). */
export class HealthRequestFailed extends Data.TaggedError('HealthRequestFailed')<{
  /** Underlying failure, kept for logs. */
  readonly cause: unknown;
}> {}

/** Every expected failure of a health check. */
export type HealthApiError = HealthWireError | HealthRequestFailed;
