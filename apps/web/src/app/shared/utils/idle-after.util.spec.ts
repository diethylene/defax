import { Subject } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { idleAfter } from './idle-after.util';

describe('idleAfter', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('success', () => {
    it('emits after the source stays silent for ms', () => {
      const source = new Subject<number>();
      const idle: undefined[] = [];
      source.pipe(idleAfter(1000)).subscribe(() => idle.push(undefined));

      vi.advanceTimersByTime(1000);

      expect(idle).toEqual([undefined]);
    });
  });

  describe('invariants', () => {
    it('resets the wait on every value', () => {
      const source = new Subject<number>();
      const idle: undefined[] = [];
      source.pipe(idleAfter(1000)).subscribe(() => idle.push(undefined));

      source.next(1);
      vi.advanceTimersByTime(900);
      source.next(2);
      vi.advanceTimersByTime(900);

      expect(idle).toEqual([]);

      vi.advanceTimersByTime(100);

      expect(idle).toEqual([undefined]);
    });

    it('emits only once', () => {
      const source = new Subject<number>();
      const idle: undefined[] = [];
      source.pipe(idleAfter(1000)).subscribe(() => idle.push(undefined));

      vi.advanceTimersByTime(1000);
      source.next(1);
      vi.advanceTimersByTime(5000);

      expect(idle).toEqual([undefined]);
    });

    it('never emits while the source keeps talking', () => {
      const source = new Subject<number>();
      const idle: undefined[] = [];
      source.pipe(idleAfter(1000)).subscribe(() => idle.push(undefined));

      vi.advanceTimersByTime(999);
      source.next(1);
      vi.advanceTimersByTime(999);
      source.next(2);
      vi.advanceTimersByTime(999);

      expect(idle).toEqual([]);
    });
  });
});
