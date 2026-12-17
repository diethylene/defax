import { formatFileSize } from './format-file-size.util';

/**
 * Formats a byte rate as a short size label per second.
 * @param bytesPerSecond Rate in bytes per second, at least zero.
 * @returns Rate label such as `11 MB/s`.
 */
export const formatByteRate = (bytesPerSecond: number): string =>
  `${formatFileSize(bytesPerSecond)}/s`;
