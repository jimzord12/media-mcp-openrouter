import { AppError } from '../errors.ts';
import type { Logger } from '../logger.ts';

// What feature modules use to answer a tool call. They refuse by throwing an exposed AppError,
// which the guard below turns into an error reply. The transport lives in server.ts.
const toolError = (text: string) => ({ isError: true as const, content: [{ type: 'text' as const, text }] });

/** A successful reply: the payload as structured content, and the same payload as text for older clients. */
export const jsonResult = <Payload extends Record<string, unknown>>(payload: Payload) => ({
  content: [{ type: 'text' as const, text: JSON.stringify(payload) }],
  structuredContent: payload,
});

/**
 * The SDK answers a thrown error with its raw message, which for a database failure holds
 * SQL and bind parameters. Every tool runs through this guard instead: a refusal the
 * service marked safe to expose becomes the reply, and any other failure is logged for
 * the operator while the caller gets a generic reply.
 */
export function guarded<Args extends unknown[], Result>(
  logger: Logger,
  tool: string,
  handler: (...args: Args) => Promise<Result>,
): (...args: Args) => Promise<Result | ReturnType<typeof toolError>> {
  return async (...args) => {
    try {
      return await handler(...args);
    } catch (error) {
      if (error instanceof AppError && error.expose) return toolError(error.message);
      logger.error({ err: error, tool }, 'tool failed');
      return toolError('Media service unavailable');
    }
  };
}
