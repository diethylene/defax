import type { Provider } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import type { FileMetadata } from '@contract/signal/file-metadata.model';
import type { Identity } from '@contract/signal/identity.model';
import { roomIdFromValue } from '@contract/signal/room-id.model';
import { Store } from '@ngrx/store';
import { ReceiveActions } from '@web/store/receive/receive.actions';
import { initialReceiveState } from '@web/store/receive/receive.reducer';
import type { ReceiveStatus } from '@web/store/receive/receive-transitions';
import { SendActions } from '@web/store/send/send.actions';
import { initialSendState } from '@web/store/send/send.reducer';
import { selectSendStatus } from '@web/store/send/send.selectors';
import type { SendStatus } from '@web/store/send/send-transitions';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { NavbarComponent } from './navbar.component';

const metadata: FileMetadata = {
  name: 'report.pdf',
  size: 3,
  mime: 'application/pdf',
  extension: 'pdf',
  lastModified: 1_700_000_000_000,
};

const peerIdentity: Identity = {
  browser: 'Firefox 121',
  os: 'Windows',
  timeZone: 'Europe/London',
  language: 'en-GB',
};

const file = new File(['abc'], 'report.pdf', {
  type: 'application/pdf',
  lastModified: 1_700_000_000_000,
});

const roomId = roomIdFromValue(0);

const matchedSend = {
  _tag: 'Transferring',
  file,
  metadata,
  roomId,
  password: 'pw',
  sas: '123456',
  peerIdentity,
  hash: { _tag: 'Complete', digest: 'abc' },
  sent: 2,
  total: 3,
  route: 'direct',
} as const;

/** A send that has finished. */
const sendDone: SendStatus = { ...matchedSend, _tag: 'Done', durationMs: 1_200 };

/** A send that is still transferring. */
const sendTransferring: SendStatus = matchedSend;

/** A receive that has failed. */
const receiveFailed: ReceiveStatus = { _tag: 'Failed', error: 'transfer-failed' };

/**
 * Pins the transfer selectors to fixed statuses and records dispatches.
 * @param sendStatus Status the send selector reports.
 * @param receiveStatus Status the receive selector reports.
 * @returns The store provider and the dispatch spy.
 */
const storeWith = (sendStatus: SendStatus, receiveStatus: ReceiveStatus) => {
  const dispatch = vi.fn();
  const provider: Provider = {
    provide: Store,
    useValue: {
      select: () => of(''),
      selectSignal: (selector: unknown) =>
        selector === selectSendStatus ? () => sendStatus : () => receiveStatus,
      dispatch,
    },
  };
  return { provider, dispatch };
};

/**
 * Renders the navbar over pinned transfer statuses with a spied router.
 * @param sendStatus Status the send selector reports.
 * @param receiveStatus Status the receive selector reports.
 * @returns The fixture, the dispatch spy, and the navigate spy.
 */
const setup = (sendStatus: SendStatus, receiveStatus: ReceiveStatus) => {
  const { provider, dispatch } = storeWith(sendStatus, receiveStatus);
  TestBed.configureTestingModule({
    imports: [NavbarComponent],
    providers: [provideRouter([]), provider],
  });
  const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
  const fixture = TestBed.createComponent(NavbarComponent);
  fixture.detectChanges();
  return { fixture, dispatch, navigate };
};

/**
 * Reads the primary nav buttons in render order.
 * @param element Rendered navbar host.
 * @returns The Send button followed by the Receive button.
 */
const primaryButtons = (element: HTMLElement): NodeListOf<HTMLButtonElement> =>
  element.querySelectorAll('nav[aria-label="Primary"] button');

/**
 * Reads the logo link.
 * @param element Rendered navbar host.
 * @returns The logo anchor, or null when it is missing.
 */
const logo = (element: HTMLElement): HTMLAnchorElement | null =>
  element.querySelector<HTMLAnchorElement>('a[aria-label="Defax home"]');

describe('NavbarComponent', () => {
  describe('success', () => {
    it('dispatches a send reset when Send is clicked and the send is done', () => {
      const { fixture, dispatch, navigate } = setup(sendDone, initialReceiveState.status);

      primaryButtons(fixture.nativeElement)[0]?.click();

      expect(dispatch).toHaveBeenCalledWith(SendActions.reset());
      expect(navigate).not.toHaveBeenCalled();
    });

    it('dispatches a receive reset when Receive is clicked and the receive failed', () => {
      const { fixture, dispatch, navigate } = setup(initialSendState.status, receiveFailed);

      primaryButtons(fixture.nativeElement)[1]?.click();

      expect(dispatch).toHaveBeenCalledWith(ReceiveActions.reset());
      expect(navigate).not.toHaveBeenCalled();
    });

    it('navigates to the idle route when the send is in flight', () => {
      const { fixture, dispatch, navigate } = setup(sendTransferring, initialReceiveState.status);

      primaryButtons(fixture.nativeElement)[0]?.click();

      expect(navigate).toHaveBeenCalledWith('/send');
      expect(dispatch).not.toHaveBeenCalled();
    });

    it('starts the send flow from the logo on a plain click', () => {
      const { fixture, dispatch, navigate } = setup(sendDone, initialReceiveState.status);

      logo(fixture.nativeElement)?.dispatchEvent(
        new MouseEvent('click', { bubbles: true, button: 0 }),
      );

      expect(dispatch).toHaveBeenCalledWith(SendActions.reset());
      expect(navigate).not.toHaveBeenCalled();
    });
  });

  describe('invariants', () => {
    it('leaves a modified logo click to the browser', () => {
      const { fixture, dispatch, navigate } = setup(sendDone, initialReceiveState.status);

      logo(fixture.nativeElement)?.dispatchEvent(
        new MouseEvent('click', { bubbles: true, button: 0, ctrlKey: true }),
      );

      expect(dispatch).not.toHaveBeenCalled();
      expect(navigate).not.toHaveBeenCalled();
    });
  });
});
