import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  connectDatabase,
  createReadinessCheck,
  type DatabaseHandle,
  expectedMigrationCount,
  runMigrations,
} from '../../src/db/client.ts';
import { buildTestApp } from '../support/app.ts';
import type { CapturedLog } from '../support/log.ts';
import { createTestDatabase } from './helpers.ts';

/** The not-ready warn lines the request wrote. */
const notReadyRecords = (log: CapturedLog) => log.records().filter((record) => record.msg === 'not ready');

/** Asks /readyz of an app whose readiness check reads `handle` against the build's migration count. */
async function askReadyz(handle: DatabaseHandle) {
  const checkReadiness = createReadinessCheck(handle.db, await expectedMigrationCount());
  const { app, log } = buildTestApp({ checkReadiness });
  const response = await app.request('/readyz');
  return { response, body: await response.text(), log };
}

/** Pins the one not-ready body shape, whatever the reason, and that the reason stays out of it. */
function expectNotReadyBody(response: Response, body: string, reason: string) {
  expect(response.status).toBe(503);
  expect(response.headers.get('content-type')).toMatch(/^application\/json/);
  expect(JSON.parse(body)).toStrictEqual({ status: 'not_ready' });
  expect(body).not.toContain(reason);
  expect(body).not.toContain('reason');
}

/** Pins the single warn record that carries the reason and the response's request ID. */
function expectReasonLogged(log: CapturedLog, response: Response, reason: string) {
  const records = notReadyRecords(log);
  expect(records).toHaveLength(1);
  const requestId = response.headers.get('x-request-id');
  expect(requestId).toBeTruthy();
  expect(records[0]).toMatchObject({ level: 40, msg: 'not ready', reason, requestId });
}

describe('GET /readyz over a migrated database', () => {
  let handle: DatabaseHandle;
  let drop: () => Promise<void>;

  beforeAll(async () => {
    ({ handle, drop } = await createTestDatabase());
    await runMigrations(handle.db);
  });
  afterAll(() => drop?.());

  it('answers 200 with exactly {status: ready} and logs no not-ready line', async () => {
    const { response, body, log } = await askReadyz(handle);
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toMatch(/^application\/json/);
    expect(JSON.parse(body)).toStrictEqual({ status: 'ready' });
    expect(notReadyRecords(log)).toHaveLength(0);
  });
});

describe('GET /readyz over an empty database', () => {
  let handle: DatabaseHandle;
  let drop: () => Promise<void>;

  beforeAll(async () => {
    ({ handle, drop } = await createTestDatabase());
  });
  afterAll(() => drop?.());

  it('answers 503 with exactly {status: not_ready} and logs migrations_pending', async () => {
    const { response, body, log } = await askReadyz(handle);
    expectReasonLogged(log, response, 'migrations_pending');
    expectNotReadyBody(response, body, 'migrations_pending');
  });
});

describe('GET /readyz over an unreachable database', () => {
  let dead: DatabaseHandle;

  beforeAll(() => {
    dead = connectDatabase({
      nodeEnv: 'test',
      databaseUrl: 'postgres://nobody:none@127.0.0.1:1/none',
      databasePoolMax: 1,
      databaseAllowPlaintext: false,
      databaseCaCert: null,
    });
  });
  afterAll(() => dead?.close());

  it('answers 503 with the same {status: not_ready} body and logs database_unreachable', async () => {
    const { response, body, log } = await askReadyz(dead);
    expectReasonLogged(log, response, 'database_unreachable');
    expectNotReadyBody(response, body, 'database_unreachable');
  });
});
