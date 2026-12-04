import { expect, it, vi } from 'vitest';
import { startUploadCleanup } from '../../src/uploads/cleanup.ts';
import { captureLog } from '../support/log.ts';

it('cleans up at startup, waits between sweeps, and lets the active sweep finish on shutdown', async () => {
  vi.useFakeTimers();
  try {
    const first = Promise.withResolvers<{ reclaimed: number; failed: number }>();
    const second = Promise.withResolvers<{ reclaimed: number; failed: number }>();
    const cleanup = vi.fn().mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
    const log = captureLog();
    const stop = startUploadCleanup({ cleanup }, 50, log.logger);

    expect(cleanup).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(200);
    expect(cleanup).toHaveBeenCalledTimes(1);
    first.reject(new Error('database connection unavailable'));
    await vi.advanceTimersByTimeAsync(50);
    expect(cleanup).toHaveBeenCalledTimes(2);
    expect(log.text()).toContain('upload cleanup failed');

    const stopped = vi.fn();
    const stopping = stop().then(stopped);
    await vi.advanceTimersByTimeAsync(50);
    expect(stopped).not.toHaveBeenCalled();
    second.resolve({ reclaimed: 1, failed: 0 });
    await stopping;
    await vi.advanceTimersByTimeAsync(50);
    expect(cleanup).toHaveBeenCalledTimes(2);
  } finally {
    vi.useRealTimers();
  }
});
