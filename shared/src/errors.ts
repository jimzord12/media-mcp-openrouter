export type AppErrorCode =
  | 'config_invalid'
  | 'invalid_request'
  | 'unauthorized'
  | 'identity_header_rejected'
  | 'not_found'
  | 'conflict'
  | 'stale_revision'
  | 'active_jobs'
  | 'not_ready'
  | 'catalog_unavailable'
  | 'internal';

export type AppErrorStatus = 400 | 401 | 403 | 404 | 409 | 413 | 429 | 500 | 503;

/**
 * An application failure with a stable code. `expose` marks messages that are safe to
 * return to a caller. Everything else is reported as a generic failure and logged.
 */
export class AppError extends Error {
  readonly code: AppErrorCode;
  readonly status: AppErrorStatus;
  readonly expose: boolean;

  constructor(
    code: AppErrorCode,
    message: string,
    options: { status?: AppErrorStatus; expose?: boolean; cause?: unknown } = {},
  ) {
    super(message, options.cause === undefined ? undefined : { cause: options.cause });
    this.name = 'AppError';
    this.code = code;
    this.status = options.status ?? 500;
    this.expose = options.expose ?? false;
  }
}
