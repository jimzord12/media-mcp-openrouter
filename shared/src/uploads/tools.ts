import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';
import type { Logger } from '../logger.ts';
import { guarded, jsonResult } from '../mcp/tools.ts';
import type { Principal } from '../users/service.ts';
import type { UploadService } from './service.ts';

export function registerUploadTools(
  server: McpServer,
  {
    uploads,
    publicOrigin,
    logger,
    principal,
    mcpTokenHash,
  }: {
    uploads: UploadService;
    publicOrigin: string;
    logger: Logger;
    principal: Principal;
    mcpTokenHash: string;
  },
): void {
  server.registerTool(
    'create_upload_link',
    {
      title: 'Create a private image upload link',
      description:
        'Create a short-lived link for one image. Give the user a separate link for each image and ask them to paste each upload reference back in chat.',
      inputSchema: z.strictObject({}),
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    },
    guarded(logger, 'create_upload_link', async () => {
      const { grant, expiresAt } = await uploads.issueGrant(principal.userId, mcpTokenHash);
      const url = new URL('/uploads/open', publicOrigin);
      url.hash = new URLSearchParams({ grant }).toString();
      return jsonResult({
        upload_url: url.toString(),
        expires_at: expiresAt.toISOString(),
        instructions:
          'Give the user one link per image. For each link, ask them to select First frame, Last frame, or Reference, upload one PNG, JPEG, or WebP up to 4 MiB, and paste the resulting upload reference back in this chat.',
      });
    }),
  );

  const inspectInput = z.strictObject({
    reference: z.string().max(512).describe('The opaque upload reference from the upload page'),
  });
  server.registerTool(
    'inspect_upload',
    {
      title: 'Inspect a private image upload',
      description:
        'Check the role, media type, byte length, and dimensions of an upload reference belonging to this account.',
      inputSchema: inspectInput,
      annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
    },
    guarded(logger, 'inspect_upload', async ({ reference }: z.infer<typeof inspectInput>) => {
      const image = await uploads.inspect(principal.userId, reference);
      return jsonResult({
        reference: image.reference,
        role: image.role,
        content_type: image.contentType,
        byte_length: image.byteLength,
        width: image.width,
        height: image.height,
      });
    }),
  );
}
