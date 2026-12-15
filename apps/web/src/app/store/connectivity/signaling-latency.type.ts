/** Signaling latency state: measuring, measured round trip, or unreachable. */
export type SignalingLatency =
  | {
      /** No measurement has finished yet. */
      readonly _tag: 'Measuring';
    }
  | {
      /** The last health check answered. */
      readonly _tag: 'Measured';
      /** Round trip in whole milliseconds. */
      readonly latencyMs: number;
      /** Epoch milliseconds when the measurement finished. */
      readonly measuredAt: number;
    }
  | {
      /** The last health check failed. */
      readonly _tag: 'Unreachable';
      /** Epoch milliseconds when the failure was recorded. */
      readonly measuredAt: number;
    };
