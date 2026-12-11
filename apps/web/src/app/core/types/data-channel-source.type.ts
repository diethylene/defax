/** Data channel members the channel handle reads and writes. */
export type DataChannelSource = EventTarget &
  Pick<
    RTCDataChannel,
    'binaryType' | 'bufferedAmount' | 'bufferedAmountLowThreshold' | 'close' | 'readyState' | 'send'
  >;
