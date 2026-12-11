import { loadMigrationConfig } from '../config.ts';
import { createLogger } from '../logger.ts';
import { runConnectionCheck } from './check.ts';
import { appliedMigrationCount, connectDatabase, runMigrations } from './client.ts';

// One-shot entrypoint: the release runs this to completion before the app is promoted.
async function applyMigrations(): Promise<void> {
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
}

// `--check` only connects and reads the applied count, so the owner can test a deployment's settings.
if (process.argv.slice(2).includes('--check')) {
  process.exitCode = await runConnectionCheck(process.env, {
    stdout: (text) => process.stdout.write(text),
    stderr: (text) => process.stderr.write(text),
  });
} else {
  await applyMigrations();
}
