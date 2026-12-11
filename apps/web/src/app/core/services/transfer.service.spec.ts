import { Injector } from '@angular/core';
import type { ControlFrame } from '@contract/channel/control-frame.model';
import type { FileMetadata } from '@contract/signal/file-metadata.model';
import { EMPTY, NEVER, of, Subject } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { RtcChannel } from '../interfaces/rtc-channel.interface';
import type { TransferRoute } from '../interfaces/transfer.interface';
import type { TransferEvent } from '../types/transfer-event.type';
import { HashService } from './hash.service';
import { SignalingService } from './signaling.service';
import { StorageService } from './storage.service';
import { TransferService } from './transfer.service';
import { WebRtcService } from './webrtc.service';

/** Metadata the sender announced for the receive under test. */
const metadata: FileMetadata = {
  name: 'report.pdf',
  size: 12345,
  mime: 'application/pdf',
  extension: 'pdf',
  lastModified: 1700000000000,
};

/** Chunk store that holds nothing and has room for the file. */
const idleStorage = {
  open: () => of(undefined),
  estimate: () => of<StorageEstimate>({ quota: metadata.size * 2, usage: 0 }),
  storeChunk: () => of(undefined),
  assemble: () => of(new Blob()),
  close: () => undefined,
};

/** Hasher that never runs, since no chunk is ever delivered. */
const idleHash = {
  hashFile: () => EMPTY,
};

/**
 * Builds a channel whose route and messages stay silent.
 * A route that never completes keeps the shared stream connected, so the
 * notifier consumes the synchronous started event before the merge subscribes
 * and nothing replays it. A completing route would reset the share and let
 * the merge see it, hiding the bug.
 * @returns Channel that emits nothing.
 */
const silentChannel = (): RtcChannel => ({
  send: () => of(undefined),
  messages$: new Subject<ArrayBuffer>(),
  drain: () => of(undefined),
  close: () => undefined,
  route$: new Subject<TransferRoute>(),
  sendControl: () => undefined,
  control$: new Subject<ControlFrame>(),
  lost$: NEVER,
});

/**
 * Builds a real TransferService on fake dependencies.
 * @param channel Channel the responder opens.
 * @returns Transfer service wired to the fakes.
 */
const createTransfer = (channel: RtcChannel): TransferService =>
  Injector.create({
    providers: [
      { provide: SignalingService, useValue: { sendSealed: () => of(undefined) } },
      { provide: WebRtcService, useValue: { openResponder: () => of(channel) } },
      { provide: StorageService, useValue: idleStorage },
      { provide: HashService, useValue: idleHash },
      { provide: TransferService, useClass: TransferService },
    ],
  }).get(TransferService);

describe('TransferService', () => {
  describe('regressions', () => {
    it('emits started with the announced total before any route event', () => {
      const transfer = createTransfer(silentChannel());
      const events: TransferEvent[] = [];
      const subscription = transfer
        .receive({ metadata, digest: 'announced-digest' })
        .subscribe((event) => events.push(event));

      subscription.unsubscribe();

      expect(events).toEqual([{ type: 'started', total: metadata.size }]);
    });
  });
});
