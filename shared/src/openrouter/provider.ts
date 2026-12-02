import type { Config } from '../config.ts';
import { createOpenRouterClient, type OpenRouterClient } from './client.ts';
import { createFakeOpenRouterClient } from './fake.ts';

/** The fake never uses `fetch`. Live calls stay off until MEDIA_PROVIDER=openrouter. */
export function selectOpenRouterClient(
  provider: Config['mediaProvider'],
  fetch: typeof globalThis.fetch,
): OpenRouterClient {
  return provider === 'openrouter' ? createOpenRouterClient({ fetch }) : createFakeOpenRouterClient();
}
