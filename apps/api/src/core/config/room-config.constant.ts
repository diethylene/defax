import * as Config from 'effect/Config';

/** Milliseconds a room lives when ROOM_TTL_MS is absent or not a positive number. */
const DEFAULT_TTL_MS = 300_000;

/** Room settings, parsed the same way by the app and by the Durable Object. */
export const roomConfig = Config.all({
  /** Lifetime of a room in milliseconds; values that are not positive fall back to the default. */
  ttlMs: Config.Int('ROOM_TTL_MS').pipe(
    Config.orElse(() => Config.succeed(DEFAULT_TTL_MS)),
    Config.map((ttlMs) => (ttlMs > 0 ? ttlMs : DEFAULT_TTL_MS)),
  ),
});
