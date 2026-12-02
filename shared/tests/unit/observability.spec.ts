import { Writable } from 'node:stream';
import { DrizzleQueryError } from 'drizzle-orm/errors';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.ts';
import type { Readiness } from '../../src/db/client.ts';
import { AppError } from '../../src/errors.ts';
import { createLogger, type Logger } from '../../src/logger.ts';

const unused = () => Promise.reject(new Error('not used here'));

function capture() {
  const lines: string[] = [];
  const sink = new Writable({
    write(chunk: Buffer, _encoding, done) {
      lines.push(chunk.toString());
      done();
    },
  });
  return {
    logger: createLogger({ logLevel: 'info', nodeEnv: 'test' }, sink),
    text: () => lines.join(''),
    records: () => lines.map((line) => JSON.parse(line) as Record<string, unknown>),
  };
}

function appWith(checkReadiness: () => Promise<Readiness>, logger: Logger) {
  return createApp({
    config: { mediaProvider: 'fake', adminBearerToken: 'A'.repeat(43) },
    logger,
    checkReadiness,
    users: { create: unused, list: unused, rotateToken: unused, revoke: unused, authenticate: async () => null },
    fixtureJobs: { submit: unused, lookup: unused },
  });
}

const failingWith = (error: Error) => () => Promise.reject(error);

describe('error responses', () => {
  it('hides the message of an unexpected failure', async () => {
    const { logger, text } = capture();
    const response = await appWith(failingWith(new Error('secret detail about host db-7')), logger).request('/readyz');
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: { code: 'internal', message: 'Media service unavailable' } });
    // The detail still reaches the operator's log.
    expect(text()).toContain('secret detail about host db-7');
  });

  it('hides the message of an application error that is not marked safe to expose', async () => {
    const error = new AppError('conflict', 'secret internal state', { status: 409 });
    const response = await appWith(failingWith(error), capture().logger).request('/readyz');
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: { code: 'conflict', message: 'Media service unavailable' } });
  });

  it('returns the message of an application error marked safe to expose', async () => {
    const error = new AppError('not_ready', 'Try again shortly', { status: 503, expose: true });
    const response = await appWith(failingWith(error), capture().logger).request('/readyz');
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: { code: 'not_ready', message: 'Try again shortly' } });
  });
});

describe('request log', () => {
  it('records the path without its query string', async () => {
    const { logger, text, records } = capture();
    const response = await appWith(async () => ({ ready: true }), logger).request('/healthz?sig=SIGNEDSECRET', {
      headers: { 'x-request-id': 'log-probe' },
    });
    expect(response.status).toBe(200);
    expect(records()).toContainEqual(
      expect.objectContaining({ msg: 'request', method: 'GET', path: '/healthz', status: 200, requestId: 'log-probe' }),
    );
    expect(text()).not.toContain('SIGNEDSECRET');
  });
});

describe('logged errors', () => {
  const failedQuery = () =>
    new DrizzleQueryError(
      'select "id" from "users" where "token_hash" = $1',
      ['HASHED-TOKEN-VALUE'],
      new Error('pool timeout'),
    );

  it('drops bind parameters from a failed database query', () => {
    const { logger, text, records } = capture();
    logger.error({ err: failedQuery() }, 'request failed');
    expect(text()).not.toContain('HASHED-TOKEN-VALUE');
    expect(records()[0]?.err).toMatchObject({
      type: 'DrizzleQueryError',
      message: 'Database query failed',
      query: 'select "id" from "users" where "token_hash" = $1',
      cause: { message: 'pool timeout' },
    });
  });

  it('drops bind parameters when a request fails on a database query', async () => {
    const { logger, text } = capture();
    const response = await appWith(failingWith(failedQuery()), logger).request('/readyz');
    expect(response.status).toBe(500);
    expect(JSON.stringify(await response.json())).not.toContain('HASHED-TOKEN-VALUE');
    expect(text()).toContain('pool timeout');
    expect(text()).not.toContain('HASHED-TOKEN-VALUE');
  });

  it('drops row values that PostgreSQL attaches to a constraint failure', () => {
    const cause = Object.assign(new Error('duplicate key value violates unique constraint "users_label_unique"'), {
      code: '23505',
      constraint: 'users_label_unique',
      detail: 'Key (label)=(ROW-VALUE) already exists.',
      where: 'ROW-VALUE context',
      internalQuery: 'ROW-VALUE query',
    });
    const { logger, text, records } = capture();
    logger.error({ err: new DrizzleQueryError('insert into "users" values ($1)', ['x'], cause) }, 'failed');
    expect(text()).not.toContain('ROW-VALUE');
    expect(records()[0]?.err).toMatchObject({ cause: { code: '23505', constraint: 'users_label_unique' } });
  });

  it('drops bind parameters when a failed query is wrapped in another error', () => {
    const wrapped = new AppError('internal', 'could not save the key', {
      cause: new Error('middle layer', { cause: failedQuery() }),
    });
    const { logger, text, records } = capture();
    logger.error({ err: wrapped }, 'failed');
    expect(text()).not.toContain('HASHED-TOKEN-VALUE');
    expect(records()[0]?.err).toMatchObject({
      type: 'AppError',
      message: 'could not save the key',
      code: 'internal',
      cause: {
        message: 'middle layer',
        cause: { type: 'DrizzleQueryError', message: 'Database query failed', cause: { message: 'pool timeout' } },
      },
    });
  });

  it('keeps ordinary errors intact', () => {
    const { logger, records } = capture();
    logger.error({ err: new TypeError('bad input') }, 'failed');
    expect(records()[0]?.err).toMatchObject({ type: 'TypeError', message: 'bad input' });
  });
});

describe('log redaction', () => {
  it.each([
    ['an authorization request header', { req: { headers: { authorization: 'SECRET' } } }],
    ['a cookie request header', { req: { headers: { cookie: 'SECRET' } } }],
    ['an x-api-key request header', { req: { headers: { 'x-api-key': 'SECRET' } } }],
    ['bare authorization headers', { headers: { authorization: 'SECRET' } }],
    ['bare cookie headers', { headers: { cookie: 'SECRET' } }],
    ['bare x-api-key headers', { headers: { 'x-api-key': 'SECRET' } }],
    ['a nested authorization value', { upstream: { authorization: 'SECRET' } }],
    ['a nested apiKey', { user: { apiKey: 'SECRET' } }],
    ['a nested api_key', { body: { api_key: 'SECRET' } }],
    ['a nested token', { issued: { token: 'SECRET' } }],
    ['a nested password', { login: { password: 'SECRET' } }],
    ['a nested secret', { settings: { secret: 'SECRET' } }],
    ['a nested token hash', { user: { tokenHash: 'SECRET' } }],
    ['a nested admin token', { config: { adminBearerToken: 'SECRET' } }],
    ['a top-level admin token', { adminBearerToken: 'SECRET' }],
    ['a nested database URL', { config: { databaseUrl: 'SECRET' } }],
    ['a top-level database URL', { databaseUrl: 'SECRET' }],
    ['a top-level signed URL', { signedUrl: 'SECRET' }],
    ['a nested signed URL', { video: { signedUrl: 'SECRET' } }],
  ])('censors %s', (_name, fields) => {
    const { logger, text } = capture();
    logger.info({ ...fields, kept: 'visible' }, 'probe');
    expect(text()).not.toContain('SECRET');
    expect(text()).toContain('[redacted]');
    expect(text()).toContain('visible');
  });

  it('leaves the other request headers readable', () => {
    const { logger, records } = capture();
    logger.info({ req: { headers: { authorization: 'SECRET', accept: '*/*' } } }, 'probe');
    expect(records()[0]).toMatchObject({ req: { headers: { authorization: '[redacted]', accept: '*/*' } } });
  });
});
