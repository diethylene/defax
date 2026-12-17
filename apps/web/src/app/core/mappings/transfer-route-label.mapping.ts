import type { TransferRoute } from '@web/core/interfaces/transfer.interface';

/** Display label for each transfer route. */
export const transferRouteLabel = {
  direct: 'Direct',
  relay: 'Relay',
} satisfies Record<TransferRoute, string>;
