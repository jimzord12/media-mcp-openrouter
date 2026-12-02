import { loadMigrationConfig } from '../config.ts';
import { createLogger } from '../logger.ts';
import { appliedMigrationCount, connectDatabase, runMigrations } from './client.ts';

// One-shot entrypoint: the release runs this to completion before the app is promoted.
const config = loadMigrationConfig();
const logger = createLogger(config);
const handle = connectDatabase(config);
try {
  await runMigrations(handle.db);
  logger.info({ applied: await appliedMigrationCount(handle.db) }, 'migrations applied');
} catch (error) {
  logger.fatal({ err: error }, 'migration failed');
  process.exitCode = 1;
} finally {
  await handle.close();
}
