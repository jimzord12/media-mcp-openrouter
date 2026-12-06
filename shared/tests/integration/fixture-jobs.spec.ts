import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { runMigrations } from '../../src/db/client.ts';
import { createUserService } from '../../src/users/service.ts';
import { createFixtureJobService, type FixtureJobService } from '../../src/videos/fixture-jobs.ts';
import { createTestDatabase } from './helpers.ts';

describe('fixture jobs by request ID', () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let jobs: FixtureJobService;

  beforeAll(async () => {
    database = await createTestDatabase();
    await runMigrations(database.handle.db);
    jobs = createFixtureJobService(database.handle.db);
  });
  afterAll(() => database?.drop());

  it("returns every user's job with the request ID, and only those", async () => {
    const users = createUserService(database.handle.db);
    const [dana, eli] = await Promise.all([users.create('Dana'), users.create('Eli')]);
    const danaPrincipal = { userId: dana.user.id, label: 'Dana' };
    const eliPrincipal = { userId: eli.user.id, label: 'Eli' };
    await jobs.submit(danaPrincipal, { requestId: 'shared_id', prompt: 'dana prompt' });
    await jobs.submit(eliPrincipal, { requestId: 'shared_id', prompt: 'eli prompt' });
    await jobs.submit(danaPrincipal, { requestId: 'other_id', prompt: 'dana other' });

    const found = await jobs.findByRequestId('shared_id');
    expect(found).toHaveLength(2);
    expect(found).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ userId: dana.user.id, requestId: 'shared_id', prompt: 'dana prompt' }),
        expect.objectContaining({ userId: eli.user.id, requestId: 'shared_id', prompt: 'eli prompt' }),
      ]),
    );
  });

  it('returns an empty list for a request ID nobody used', async () => {
    expect(await jobs.findByRequestId('never_used')).toEqual([]);
  });
});
