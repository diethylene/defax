import { Pipe, type PipeTransform } from '@angular/core';
import type { DurationStyle } from '../types/duration-style.type';
import { formatDuration } from '../utils/format-duration.util';

/** Formats millisecond durations for display in templates. */
@Pipe({ name: 'duration' })
export class DurationPipe implements PipeTransform {
  /**
   * Formats a duration in milliseconds in the requested style.
   * @param ms Duration in milliseconds.
   * @param style How the duration is written: clock or short.
   * @returns Formatted duration label.
   */
  transform(ms: number, style: DurationStyle): string {
    return formatDuration(ms, style);
  }
}
