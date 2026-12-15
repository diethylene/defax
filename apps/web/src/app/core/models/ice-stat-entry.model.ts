import * as Schema from 'effect/Schema';

/** One stat entry, reduced to the fields that decide the route and link stats. */
export const IceStatEntry = Schema.Struct({
  /** Stats entry identifier. */
  id: Schema.String,
  /** Stats entry kind, such as `candidate-pair` or `local-candidate`. */
  type: Schema.String,
  /** Whether this pair carried the selected traffic. */
  selected: Schema.optional(Schema.Boolean),
  /** Whether this pair was nominated by the controlling agent. */
  nominated: Schema.optional(Schema.Boolean),
  /** Local candidate a pair refers to. */
  localCandidateId: Schema.optional(Schema.String),
  /** Remote candidate a pair refers to. */
  remoteCandidateId: Schema.optional(Schema.String),
  /** ICE candidate kind, such as `host`, `srflx`, or `relay`. */
  candidateType: Schema.optional(Schema.String),
  /** Round-trip time of this candidate pair, in seconds. */
  currentRoundTripTime: Schema.optional(Schema.Number),
});

/** The stat fields the route and link stats read. */
export type IceStatEntry = typeof IceStatEntry.Type;
