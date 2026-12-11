import type { SignalLoss } from '@web/shared/types/signal-loss.type';

/** Store tag a send or receive fails with once its connection is lost. */
type LossErrorTag = 'peer-lost' | 'connection-lost' | 'room-expired';

/** Store tag for each reason the signaling connection ends. */
export const lossErrorTag = {
  'peer-left': 'peer-lost',
  'room-expired': 'room-expired',
  'relay-lost': 'connection-lost',
} satisfies Record<SignalLoss, LossErrorTag>;
