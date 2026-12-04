import type { Logger } from '../logger.ts';
import type { Principal } from '../users/service.ts';

/** The per-request variables every route can read. `createApp` sets them before any router runs. */
export type AppEnv = { Variables: { requestId: string; logger: Logger } };

/** Routes behind `requireUser`, where the signed-in principal is always set. */
export type UserEnv = { Variables: AppEnv['Variables'] & { principal: Principal; mcpTokenHash: string } };
