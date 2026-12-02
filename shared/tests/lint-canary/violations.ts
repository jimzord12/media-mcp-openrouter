// Deliberate violations. `pnpm run lint` runs scripts/lint.mjs, which fails unless the linter
// reports every one of them in the same run that checks the real files. Your editor will
// show these as errors: that is the point. Nothing imports this file. scripts/lint.mjs finds
// each violation by its source text, so change the two together.
import { eq } from 'drizzle-orm';
import type { Database } from '../../src/db/client.ts';
import { users } from '../../src/db/schema.ts';
import type { UserService } from '../../src/users/service.ts';

// A Drizzle query that is built and never awaited never runs.
export function unawaitedQuery(db: Database, id: string): void {
  db.update(users).set({ status: 'revoked' }).where(eq(users.id, id));
}

// A promise that is never awaited loses its result and its failure.
export function unawaitedCall(service: UserService, id: string): void {
  service.revoke(id);
}

// An async callback where nothing waits for it.
export function asyncCallback(service: UserService, ids: string[]): void {
  ids.forEach(async (id) => {
    await service.revoke(id);
  });
}

// Awaiting a plain value.
export async function awaitedValue(): Promise<number> {
  return await 5;
}

// A plain rule that needs no type information.
export function leftoverDebugger(): void {
  debugger;
}
