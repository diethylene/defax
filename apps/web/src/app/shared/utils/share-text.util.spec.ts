import * as Result from 'effect/Result';
import { firstValueFrom } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { shareText } from './share-text.util';

/**
 * Builds a navigator fake whose share call settles as given.
 * @param share Share implementation used by the fake.
 * @returns Navigator slice exposing only the share member.
 */
const sharingNav = (share: () => Promise<void>): Pick<Navigator, 'share'> => ({ share });

describe('shareText', () => {
  describe('success', () => {
    it('succeeds when the share sheet resolves', async () => {
      const nav = sharingNav(() => Promise.resolve());

      const result = await firstValueFrom(shareText(nav, '482913-apple-orca'));

      expect(result).toEqual(Result.succeed(undefined));
    });
  });

  describe('invariants', () => {
    it('returns ShareDismissed when the share sheet is dismissed', async () => {
      const nav = sharingNav(() => Promise.reject(new DOMException('dismissed', 'AbortError')));

      const result = await firstValueFrom(shareText(nav, '482913-apple-orca'));

      expect(result).toEqual(Result.fail({ _tag: 'ShareDismissed' }));
    });

    it('returns ShareFailed with the cause when sharing rejects otherwise', async () => {
      const cause = new Error('share unavailable');
      const nav = sharingNav(() => Promise.reject(cause));

      const result = await firstValueFrom(shareText(nav, '482913-apple-orca'));

      expect(result).toEqual(Result.fail({ _tag: 'ShareFailed', cause }));
    });
  });
});
