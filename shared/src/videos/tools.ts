import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { type FixtureJob, promptSchema, requestIdSchema } from '../db/schema.ts';
import { AppError } from '../errors.ts';
import type { Logger } from '../logger.ts';
import { guarded, jsonResult } from '../mcp/tools.ts';
import type { Principal } from '../users/service.ts';
import type { FixtureJobService } from './fixture-jobs.ts';
import { fixturePlaybackUrl, type PlaybackSigner } from './playback-links.ts';

// One flat object: a union would emit `anyOf`, which connector clients may reject as a tool input.
const fixtureInputSchema = z.strictObject({
  action: z.enum(['submit', 'lookup']),
  request_id: requestIdSchema,
  prompt: promptSchema.optional(),
});

const refuse = (message: string) => new AppError('invalid_request', message, { status: 400, expose: true });

export interface VideoToolDependencies {
  fixtureJobs: FixtureJobService;
  playbackSigner: PlaybackSigner;
  publicOrigin: string;
  /** The same clock the playback route checks links against. */
  now: () => Date;
  logger: Logger;
  principal: Principal;
}

export function registerVideoTools(
  server: McpServer,
  { fixtureJobs, playbackSigner, publicOrigin, now, logger, principal }: VideoToolDependencies,
): void {
  // Every reply signs a fresh link, so a lookup is how the user replaces one that expired.
  const fixtureReply = (job: FixtureJob) => {
    const { exp, sig } = playbackSigner.issue({ requestId: job.requestId, userId: principal.userId }, now());
    return jsonResult({
      request_id: job.requestId,
      prompt: job.prompt,
      representation: job.representation,
      image_sha256: job.imageSha256,
      created_at: job.createdAt.toISOString(),
      status: 'available' as const,
      playback_url: fixturePlaybackUrl({ publicOrigin, requestId: job.requestId, exp, sig }),
      playback_expires_at: new Date(exp * 1000).toISOString(),
    });
  };

  server.registerTool(
    'mobile_fixture',
    {
      title: 'Transport fixture',
      description:
        'Zero-cost transport test. Submit an exact prompt under a request ID, or look up a job you saved earlier. Request IDs are private to your account. The result holds playback_url, a link to a three-second test clip (red, then green, then blue) that works for 10 minutes without signing in: give it to the user to open. A lookup returns a fresh link. Generates no video and spends no credits.',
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
