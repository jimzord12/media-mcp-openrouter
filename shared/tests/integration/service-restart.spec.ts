import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { hashToken } from '../../src/auth/secrets.ts';
import { loadConfig } from '../../src/config.ts';
import { runMigrations } from '../../src/db/client.ts';
import { createService } from '../../src/service.ts';
import { createUserService } from '../../src/users/service.ts';
import { required } from '../support/config.ts';
import { captureLog } from '../support/log.ts';
import { createUserWithKey, expectRefusal, textReservation, videoJobRefusals } from '../support/video-jobs.ts';
import { createTestDatabase } from './helpers.ts';

// The injected clock, far from the database's own.
const T = new Date('2026-03-01T12:00:00.000Z');
const afterSeconds = (seconds: number) => new Date(T.getTime() + seconds * 1000);

describe('createService', () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  const built: Awaited<ReturnType<typeof createService>>[] = [];

  async function build(now: () => Date) {
    const service = await createService(loadConfig(required), {
      logger: captureLog().logger,
      database: database.handle,
      now,
    });
    built.push(service);
    return service;
  }

  beforeAll(async () => {
    database = await createTestDatabase();
    await runMigrations(database.handle.db);
  });
  afterAll(async () => {
    for (const service of built) await service.app.closeMcp();
    await database?.drop();
  });

  it('lets a second service on the same database end the job the first one left', async () => {
    const { userId } = await createUserWithKey(database.handle.db);
    const first = await build(() => T);

    const started = await first.videoJobs.start(textReservation(userId, 'before-restart'));
    expect(started).toMatchObject({ outcome: 'created', job: { status: 'submitted', submittedAt: T } });
    await expectRefusal(
      first.videoJobs.start(textReservation(userId, 'while-running')),
      videoJobRefusals.perUserLimit(1),
    );

    // The first service is dropped; the database handle is the test's and stays open.
    const second = await build(() => afterSeconds(5));
    const reservation = textReservation(userId, 'before-restart');
    expect(await second.videoJobs.lookup(userId, 'before-restart', reservation.input)).toEqual({
      ...started.job,
      status: 'completed',
      finishedAt: afterSeconds(5),
    });
    await expect(second.videoJobs.start(textReservation(userId, 'after-restart'))).resolves.toMatchObject({
      outcome: 'created',
    });
  });

  it('gives the upload service the clock it is given', async () => {
    const { user, token } = await createUserService(database.handle.db).create('Upload clock');
    const service = await build(() => T);

    const { expiresAt } = await service.uploads.issueGrant(user.id, hashToken(token));

    expect(expiresAt).toEqual(afterSeconds(10 * 60));
  });
});
