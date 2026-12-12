import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { loadConfig } from '../../src/config.ts';
import { connectDatabase, type DatabaseHandle, runMigrations } from '../../src/db/client.ts';
import { grantServiceAccess } from '../../src/db/grants.ts';
import { videoJobs } from '../../src/db/schema.ts';
import { createService } from '../../src/service.ts';
import { required } from '../support/config.ts';
import { createRoleDatabase, type RoleDatabase } from '../support/database-roles.ts';
import { captureLog } from '../support/log.ts';
import { createUserWithKey, textReservation } from '../support/video-jobs.ts';
import { testConnectionConfig } from './helpers.ts';

// The service on the restricted role the migrator grants, as in production: it accepts a fake video job.

describe('the video job service on the restricted service role', () => {
  let database: RoleDatabase | undefined;
  let service: DatabaseHandle | undefined;

  beforeAll(async () => {
    database = await createRoleDatabase();
    const migrator = connectDatabase(testConnectionConfig(database.migrationUrl, 2));
    try {
      await runMigrations(migrator.db);
      await grantServiceAccess(migrator.db, database.serviceRole);
    } finally {
      await migrator.close();
    }
    service = connectDatabase(testConnectionConfig(database.serviceUrl, 2));
  });
  afterAll(async () => {
    await service?.close();
    await database?.drop();
  });

  it('reserves and submits a text job, and the row reads back as submitted', async () => {
    if (!service) throw new Error('the service handle was not opened');
    const built = await createService(loadConfig(required), { logger: captureLog().logger, database: service });
    try {
      const { userId } = await createUserWithKey(service.db);

      const result = await built.videoJobs.start(textReservation(userId, 'restricted-role'));

      expect(result.outcome).toBe('created');
      expect(result.job.status).toBe('submitted');
      const rows = await service.db
        .select({ status: videoJobs.status, userId: videoJobs.userId, provider: videoJobs.provider })
        .from(videoJobs)
        .where(eq(videoJobs.id, result.job.id));
      expect(rows).toEqual([{ status: 'submitted', userId, provider: 'fake' }]);
    } finally {
      await built.app.closeMcp();
    }
  });
});
