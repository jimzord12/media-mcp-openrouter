import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { type FixtureJob, promptSchema, requestIdSchema } from '../db/schema.ts';
import { AppError } from '../errors.ts';
import type { Logger } from '../logger.ts';
import { guarded, jsonResult } from '../mcp/tools.ts';
import type { Principal } from '../users/service.ts';
import type { FixtureJobService } from './fixture-jobs.ts';

// One flat object: a union would emit `anyOf`, which connector clients may reject as a tool input.
const fixtureInputSchema = z.strictObject({
  action: z.enum(['submit', 'lookup']),
  request_id: requestIdSchema,
  prompt: promptSchema.optional(),
});

const refuse = (message: string) => new AppError('invalid_request', message, { status: 400, expose: true });

const fixtureReply = (job: FixtureJob) =>
  jsonResult({
    request_id: job.requestId,
    prompt: job.prompt,
    representation: job.representation,
    image_sha256: job.imageSha256,
    created_at: job.createdAt.toISOString(),
    status: 'available' as const,
  });

export interface VideoToolDependencies {
  fixtureJobs: FixtureJobService;
  logger: Logger;
  principal: Principal;
}

export function registerVideoTools(server: McpServer, { fixtureJobs, logger, principal }: VideoToolDependencies): void {
  server.registerTool(
    'mobile_fixture',
    {
      title: 'Transport fixture',
      description:
        'Zero-cost transport test. Submit an exact prompt under a request ID, or look up a job you saved earlier. Request IDs are private to your account. Generates no video and spends no credits.',
      inputSchema: fixtureInputSchema,
      annotations: { idempotentHint: true, openWorldHint: false },
    },
    guarded(logger, 'mobile_fixture', async ({ action, request_id, prompt }: z.infer<typeof fixtureInputSchema>) => {
      if (action === 'lookup') {
        if (prompt !== undefined) throw refuse('Lookup takes just a request ID.');
        return fixtureReply(await fixtureJobs.lookup(principal, request_id));
      }
      if (prompt === undefined || !prompt.trim()) throw refuse('Expected a non-empty prompt up to 4000 characters.');
      return fixtureReply(await fixtureJobs.submit(principal, { requestId: request_id, prompt }));
    }),
  );
}
