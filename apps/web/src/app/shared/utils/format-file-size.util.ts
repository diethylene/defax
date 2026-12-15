const UNITS = ['B', 'KB', 'MB', 'GB', 'TB'] as const;

/**
 * Formats a byte count as a short file size label.
 * @param bytes Size in bytes, at least zero.
 * @returns Size label such as `1.5 KB` or `48 MB`.
 */
export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 B';

  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), UNITS.length - 1);
  const size = bytes / 1024 ** exponent;
  const precision = exponent === 0 || size >= 10 ? 0 : 1;

  return `${size.toFixed(precision)} ${UNITS[exponent]}`;
};
