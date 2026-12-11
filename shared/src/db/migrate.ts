import { loadMigrationConfig } from '../config.ts';
import { createLogger } from '../logger.ts';
import { runConnectionCheck } from './check.ts';
import { appliedMigrationCount, connectDatabase, migratorConnectionConfig, runMigrations } from './client.ts';
import { grantServiceAccess, serviceGrantee } from './grants.ts';

// One-shot entrypoint: the release runs this to completion before the app is promoted.
async function applyMigrations(): Promise<void> {
  const config = loadMigrationConfig();
  const logger = createLogger(config);
  const grantee = serviceGrantee(config);
  // With a migration user set, no connection is ever opened with the service's URL.
  const handle = connectDatabase(migratorConnectionConfig(config));
  try {
    try {
      await runMigrations(handle.db);
      logger.info({ applied: await appliedMigrationCount(handle.db) }, 'migrations applied');
    } catch (error) {
      logger.fatal({ err: error }, 'migration failed');
      process.exitCode = 1;
      return;
    }
    if (grantee === null) return;
    // Granted again on every run, so tables added since are covered. The migrations above stay applied either way.
    try {
      await grantServiceAccess(handle.db, grantee);
      logger.info('migration grants applied');
    } catch {
      // The server's message names the role, so the failure is logged without it.
      logger.fatal('migration grants failed');
      process.exitCode = 1;
    }
  } finally {
    await handle.close();
  }
}

// `--check` connects as the migrator, reads the migration user's rights and the applied count, and changes nothing,
// so a deployment's settings can be tested before a deploy.
if (process.argv.slice(2).includes('--check')) {
  process.exitCode = await runConnectionCheck(process.env, {
    stdout: (text) => process.stdout.write(text),
    stderr: (text) => process.stderr.write(text),
  });
} else {
  await applyMigrations();
}
