import { describe, expect, it } from 'vitest';
import type { LogoTarget } from '../interfaces/logo-target.interface';
import { logoTarget } from './logo-target.util';

/** Target shown from anywhere inside the send flow. */
const receiveTarget: LogoTarget = { route: '/receive', label: 'Switch to Receive' };

/** Target shown everywhere outside the send flow. */
const sendTarget: LogoTarget = { route: '/send', label: 'Switch to Send' };

describe('logoTarget', () => {
  describe('success', () => {
    it('links to receive from the send page', () => {
      expect(logoTarget('/send')).toEqual(receiveTarget);
    });

    it('links to receive from a send step page', () => {
      expect(logoTarget('/send/code')).toEqual(receiveTarget);
    });

    it('links to send from the receive page', () => {
      expect(logoTarget('/receive')).toEqual(sendTarget);
    });

    it('links to send from a receive step page', () => {
      expect(logoTarget('/receive/confirm')).toEqual(sendTarget);
    });

    it('links to send from the help page', () => {
      expect(logoTarget('/help')).toEqual(sendTarget);
    });

    it('links to send from the relay help page', () => {
      expect(logoTarget('/relay-help')).toEqual(sendTarget);
    });
  });

  describe('invariants', () => {
    it('links to send before the first navigation', () => {
      expect(logoTarget(undefined)).toEqual(sendTarget);
    });

    it('ignores the query and fragment when matching the flow', () => {
      expect(logoTarget('/send?x=1#y')).toEqual(receiveTarget);
    });

    it('does not treat a longer first segment as the send flow', () => {
      expect(logoTarget('/sender')).toEqual(sendTarget);
    });
  });
});
