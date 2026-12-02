import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';
import type { SettingsAccess } from '../auth/settings-access.ts';
import type { Config } from '../config.ts';
import type { Logger } from '../logger.ts';
import { guarded, jsonResult } from '../mcp/tools.ts';
import type { Principal } from '../users/service.ts';
import type { KeyAllowance, KeyVerification, OpenRouterClient } from './client.ts';
import type { KeyStore } from './key-store.ts';

// Strict and empty: any argument, a key included, is refused before a handler runs.
// Keys are entered only on the private settings page.
const noArguments = z.strictObject({});

export type SettingsAction = 'set' | 'replace' | 'clear';

const toolActions = {
  set_openrouter_key: 'set',
  replace_openrouter_key: 'replace',
  clear_openrouter_key: 'clear',
} as const satisfies Record<string, SettingsAction>;

const actionDescriptions: Record<SettingsAction, string> = {
  set: 'Open the private settings page to enter a new OpenRouter key. If a key already exists, report that and offer replacement. Never ask for a key in chat.',
  replace: 'Open the private settings page to replace the OpenRouter key. Never ask for a key in chat.',
  clear: 'Open the private settings page to clear the OpenRouter key. Never ask for a key in chat.',
};

/** What a set, replace or clear request means for the key the user has now, as in the Worker. */
export function disposition(action: SettingsAction, configured: boolean) {
  if (action === 'set' && configured) return 'already_configured' as const;
  if (action !== 'set' && !configured) return 'not_configured' as const;
  return 'action_required' as const;
}

export interface KeyToolDependencies {
  keyStore: KeyStore;
  settingsAccess: SettingsAccess;
  openRouter: OpenRouterClient;
  config: Pick<Config, 'mediaProvider' | 'publicOrigin'>;
  logger: Logger;
  principal: Principal;
}

export function registerKeyTools(server: McpServer, deps: KeyToolDependencies): void {
  const { keyStore, settingsAccess, openRouter, config, logger, principal } = deps;

  /** A settings link with a fresh grant for the caller. The grant is the only credential in it. */
  async function settingsUrl(action?: SettingsAction): Promise<string> {
    const url = new URL('/settings/open', config.publicOrigin);
    url.searchParams.set('grant', await settingsAccess.issueGrant(principal.userId));
    if (action) url.searchParams.set('action', action);
    return url.toString();
  }

  async function verifyStoredKey(now: Date): Promise<KeyVerification> {
    let current: Awaited<ReturnType<KeyStore['readCurrent']>>;
    try {
      current = await keyStore.readCurrent(principal.userId);
    } catch (error) {
      // The error carries no key material, so it is safe to log for the operator.
      logger.warn({ err: error }, 'stored OpenRouter key unreadable');
      return { status: 'unavailable' };
    }
    // A key cleared since the status read reads as unavailable until the next check.
    return current ? openRouter.verifyKey(current.apiKey, now) : { status: 'unavailable' };
  }

  server.registerTool(
    'get_openrouter_key_status',
    {
      title: 'OpenRouter key status',
      description:
        'Verify the configured OpenRouter key and return its masked details and OpenRouter allowance, with a link to the private settings page. Never ask for a key in chat.',
      inputSchema: noArguments,
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    guarded(logger, 'get_openrouter_key_status', async () => {
      const now = new Date();
      const stored = await keyStore.status(principal.userId);
      const verification = stored.configured ? await verifyStoredKey(now) : null;
      const allowance: KeyAllowance | null =
        verification && 'allowance' in verification ? verification.allowance : null;
      return jsonResult({
        status: verification?.status ?? 'not_configured',
        configured: stored.configured,
        last_four: stored.lastFour,
        provider: config.mediaProvider,
        key_limit_usd: allowance?.limit ?? null,
        key_remaining_usd: allowance?.remaining ?? null,
        key_limit_reset: allowance?.reset ?? null,
        key_expires_at: allowance?.expiresAt ?? null,
        checked_at: stored.configured ? now.toISOString() : null,
        settings_url: await settingsUrl(),
      });
    }),
  );

  for (const [name, action] of Object.entries(toolActions)) {
    server.registerTool(
      name,
      {
        title: `${action[0]?.toUpperCase()}${action.slice(1)} OpenRouter key`,
        description: actionDescriptions[action],
        inputSchema: noArguments,
        annotations: { readOnlyHint: true, openWorldHint: false },
      },
      guarded(logger, name, async () => {
        const { configured } = await keyStore.status(principal.userId);
        const status = disposition(action, configured);
        const next = status === 'already_configured' ? 'replace' : status === 'not_configured' ? 'set' : action;
        return jsonResult({ status, configured, settings_url: await settingsUrl(next) });
      }),
    );
  }
}
