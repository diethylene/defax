/** One ICE local candidate reduced to the fields that decide readiness. */
export interface GatheredCandidate {
  /** ICE candidate kind, such as `host`, `srflx`, or `relay`. */
  readonly candidateType: string;
  /** Mapped address, present on server-reflexive candidates. */
  readonly address?: string;
  /** Mapped port, present on server-reflexive candidates. */
  readonly port?: number;
}
