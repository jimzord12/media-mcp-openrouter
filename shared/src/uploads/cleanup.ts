import type { Logger } from '../logger.ts';
import type { UploadService } from './service.ts';

/** Starts with one sweep and waits a full interval after each sweep before starting the next. */
export function startUploadCleanup(uploads: Pick<UploadService, 'cleanup'>, intervalMs: number, logger: Logger) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stopped = false;
  let inFlight = sweep();

  async function sweep(): Promise<void> {
    try {
      const { failed } = await uploads.cleanup();
      if (failed > 0) logger.warn({ failed }, 'upload cleanup will retry');
    } catch (error) {
      logger.error({ err: error }, 'upload cleanup failed');
    }
    if (!stopped) {
      timer = setTimeout(() => {
        inFlight = sweep();
      }, intervalMs).unref();
    }
  }

  return async () => {
    stopped = true;
    clearTimeout(timer);
    await inFlight;
  };
}
