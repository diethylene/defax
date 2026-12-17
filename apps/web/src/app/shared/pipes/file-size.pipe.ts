import { Pipe, type PipeTransform } from '@angular/core';
import { formatFileSize } from '../utils/format-file-size.util';

/** Tells whether a value is a size the pipe can format. */
const isSize = (value: number | null | undefined): value is number =>
  value !== null && value !== undefined && value >= 0;

/** Formats byte counts for display in templates. */
@Pipe({ name: 'fileSize' })
export class FileSizePipe implements PipeTransform {
  /**
   * Formats a byte count, or returns an empty string for absent or negative sizes.
   * @param value Byte count to format.
   * @returns Formatted size label, or an empty string.
   */
  transform(value: number | null | undefined): string {
    if (!isSize(value)) return '';
    return formatFileSize(value);
  }
}
