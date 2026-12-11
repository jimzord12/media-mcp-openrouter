import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { loadConfig } from '../../src/config.ts';
import { connectDatabase, createReadinessCheck, expectedMigrationCount } from '../../src/db/client.ts';
import { required } from '../support/config.ts';
import { runMigrateEntry } from '../support/migrate.ts';
import { createTestCertificates, startTlsProxy, type TestCertificates, type TlsProxy } from '../support/tls.ts';
import { createTestDatabase } from './helpers.ts';

// Production's database TLS (L1, TASK-25.3) and the connection check (L9, TASK-25.4) through a real TLS handshake:
// a proxy on 127.0.0.1 answers PostgreSQL's TLS request with a synthetic certificate and passes the decrypted bytes
// to the plain test database. So these show what pg really does with the pool options: it verifies the chain and the
// host name, it uses DATABASE_CA_CERT, and no sslmode in DATABASE_URL turns that off.

describe('production database connections through a TLS proxy', () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let certificates: TestCertificates;
  let loopback: TlsProxy;
  let otherHost: TlsProxy;

  beforeAll(async () => {
    database = await createTestDatabase();
    certificates = createTestCertificates();
    const target = new URL(database.url);
    const upstream = { host: target.hostname, port: Number(target.port || 5432) };
    loopback = await startTlsProxy(upstream, certificates.loopback);
    otherHost = await startTlsProxy(upstream, certificates.otherHost);
  });

  afterAll(async () => {
    await loopback?.close();
    await otherHost?.close();
    await database?.drop();
  });

  /** The scratch database's URL through `proxy`, with `query` as its whole query string. */
  function through(proxy: TlsProxy, query = 'sslmode=disable'): string {
    const url = new URL(database.url);
    url.hostname = '127.0.0.1';
    url.port = String(proxy.port);
    url.search = query;
    return url.toString();
  }

  const check = (variables: Record<string, string>) => runMigrateEntry({ NODE_ENV: 'production', ...variables });
  const refusedCertificate = { code: 1, stdout: '', stderr: 'connection check failed: tls_certificate\n' };

  it.each(['sslmode=disable', 'sslmode=no-verify', 'ssl=false', 'sslmode=require'])(
    'without DATABASE_CA_CERT, --check refuses the unknown authority over TLS, whatever %s says',
    async (query) => {
      const before = loopback.openings().length;
      expect(await check({ DATABASE_URL: through(loopback, query) })).toEqual(refusedCertificate);
      expect(loopback.openings().slice(before)).toEqual(['tls']);
    },
  );

  it.each([
    ['real newlines', (pem: string) => pem],
    ['\\n escapes on one line', (pem: string) => pem.replaceAll('\n', '\\n')],
  ])('with DATABASE_CA_CERT in %s, --check connects over verified TLS despite sslmode=disable', async (_name, form) => {
    const before = loopback.openings().length;
    const result = await check({ DATABASE_URL: through(loopback), DATABASE_CA_CERT: form(certificates.caPem) });
    expect(result).toEqual({ code: 0, stdout: 'connected\n0 applied\nmigration rights: ok\n', stderr: '' });
    expect(loopback.openings().slice(before)).toEqual(['tls']);
  });

  it('refuses a certificate from the right authority that names another host', async () => {
    const result = await check({ DATABASE_URL: through(otherHost), DATABASE_CA_CERT: certificates.caPem });
    expect(result).toEqual(refusedCertificate);
  });

  it('refuses the certificate when DATABASE_CA_CERT is another authority', async () => {
    const result = await check({ DATABASE_URL: through(loopback), DATABASE_CA_CERT: certificates.otherCaPem });
    expect(result).toEqual(refusedCertificate);
  });

  it('sends plaintext only with DATABASE_ALLOW_PLAINTEXT=true, which this proxy refuses', async () => {
    const before = loopback.openings().length;
    const result = await check({ DATABASE_URL: through(loopback), DATABASE_ALLOW_PLAINTEXT: 'true' });
    expect(result.code).toBe(1);
    expect(result.stdout).toBe('');
    expect(loopback.openings().slice(before)).toEqual(['plaintext']);
  });

  it('the service config connects with the CA and is refused without it', async () => {
    const service = (extra: Record<string, string>) =>
      loadConfig({
        ...required,
        NODE_ENV: 'production',
        UPLOAD_STORAGE_ALLOW_MEMORY: 'true',
        DATABASE_URL: through(loopback),
        ...extra,
      });
    const expected = await expectedMigrationCount();
    const before = loopback.openings().length;
    for (const [extra, reason] of [
      [{ DATABASE_CA_CERT: certificates.caPem }, 'migrations_pending'],
      [{}, 'database_unreachable'],
    ] as const) {
      const handle = connectDatabase(service(extra));
      try {
        expect(await createReadinessCheck(handle.db, expected)()).toEqual({ ready: false, reason });
      } finally {
        await handle.close();
      }
    }
    const openings = loopback.openings().slice(before);
    expect(openings.length).toBeGreaterThanOrEqual(2);
    expect(openings.every((opening) => opening === 'tls')).toBe(true);
  });
});
