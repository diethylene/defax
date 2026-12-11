import type { Success } from 'effect/Config';
import * as ConfigProvider from 'effect/ConfigProvider';
import * as Effect from 'effect/Effect';
import { roomConfig } from './room-config.constant';

/**
 * Parses the room settings from Durable Object bindings, which are handed in without layers.
 * @param env Bindings the room's Durable Object received.
 * @returns The room settings.
 */
export const roomConfigFrom = (env: unknown): Success<typeof roomConfig> =>
  Effect.runSync(roomConfig.parse(ConfigProvider.fromUnknown(env)));
