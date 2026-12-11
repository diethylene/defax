import * as Schema from 'effect/Schema';

/** A string frame on the data channel; binary frames carry file chunks. */
export const ControlFrame = Schema.Union([
  /** Heartbeat proving the sender is still there. */
  Schema.Struct({ type: Schema.Literal('ping') }),
  /** The receiver's verdict on the assembled file. */
  Schema.Struct({
    type: Schema.Literal('verify-result'),
    /** Whether the file digest matched the announced one. */
    ok: Schema.Boolean,
  }),
]);

/** A validated data-channel control frame. */
export type ControlFrame = typeof ControlFrame.Type;
