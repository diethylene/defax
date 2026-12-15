import * as Schema from 'effect/Schema';
import { IceStatEntry } from './ice-stat-entry.model';

/** Decoder for a whole stats snapshot. */
export const IceStats = Schema.Array(IceStatEntry);

/** The stat fields of a whole stats snapshot. */
export type IceStats = typeof IceStats.Type;
