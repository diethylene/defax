/** Latest sampled stats of the open link. */
export interface LinkStats {
  /** Round-trip time of the chosen candidates in milliseconds, when reported. */
  readonly rttMs: number | undefined;
  /** Bytes queued in the data channel's send buffer. */
  readonly bufferedBytes: number;
}
