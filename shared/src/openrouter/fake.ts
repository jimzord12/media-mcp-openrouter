import { classifyKey, type KeyVerification, type OpenRouterClient } from './client.ts';

// The fake for MEDIA_PROVIDER=fake never touches the network. A key is well formed when it is `sk-or-v1-`
// followed by at least 16 letters or digits. A well-formed key is connected with a fixed allowance, unless
// it ends in one of these suffixes, which drive the other outcomes:
//   -invalid      OpenRouter rejected the key
//   -expired      the key expired a day before `now`
//   -management   a management key
//   -unavailable  OpenRouter could not be reached
// Anything else is invalid.
const fakeKey = /^sk-or-v1-[A-Za-z0-9]{16,}(?:-(invalid|expired|management|unavailable))?$/;
const allowance = { limit: 10, remaining: 10, reset: 'monthly' as const };
const dayMs = 86_400_000;

export function createFakeOpenRouterClient(): OpenRouterClient {
  return {
    async verifyKey(apiKey, now): Promise<KeyVerification> {
      const match = fakeKey.exec(apiKey);
      if (!match) return { status: 'invalid' };
      switch (match[1]) {
        case 'invalid':
          return { status: 'invalid' };
        case 'unavailable':
          return { status: 'unavailable' };
        case 'management':
          return classifyKey({ ...allowance, expiresAt: null, privileged: true }, now);
        case 'expired': {
          const expiresAt = new Date(now.getTime() - dayMs).toISOString();
          return classifyKey({ ...allowance, expiresAt, privileged: false }, now);
        }
        default:
          return classifyKey({ ...allowance, expiresAt: null, privileged: false }, now);
      }
    },
  };
}
