import { generateKeyPairSync, type KeyObject, randomBytes, sign } from 'node:crypto';
import { createServer, connect as netConnect, type Socket } from 'node:net';
import { TLSSocket } from 'node:tls';

// Synthetic TLS for the database tests: a certificate authority and server certificates made in memory for each
// run, and a proxy that answers PostgreSQL's TLS request with them and passes the decrypted bytes on to the plain
// test database. Nothing here is a real certificate or key, and no key is ever written to disk.

// --- DER, only what an X.509 certificate needs -------------------------------------------------------------------

function length(size: number): Buffer {
  if (size < 0x80) return Buffer.from([size]);
  const bytes: number[] = [];
  for (let rest = size; rest > 0; rest = Math.floor(rest / 256)) bytes.unshift(rest % 256);
  return Buffer.from([0x80 | bytes.length, ...bytes]);
}

const tlv = (tag: number, content: Buffer) => Buffer.concat([Buffer.from([tag]), length(content.length), content]);
const sequence = (...items: Buffer[]) => tlv(0x30, Buffer.concat(items));
const set = (...items: Buffer[]) => tlv(0x31, Buffer.concat(items));
const explicit = (tag: number, content: Buffer) => tlv(0xa0 + tag, content);
const octets = (content: Buffer) => tlv(0x04, content);
const bits = (content: Buffer, unused = 0) => tlv(0x03, Buffer.concat([Buffer.from([unused]), content]));
const utf8 = (text: string) => tlv(0x0c, Buffer.from(text, 'utf8'));
const yes = () => tlv(0x01, Buffer.from([0xff]));

function integer(value: Buffer): Buffer {
  return tlv(0x02, (value[0] ?? 0) & 0x80 ? Buffer.concat([Buffer.from([0]), value]) : value);
}

function oid(dotted: string): Buffer {
  const [first = 0, second = 0, ...rest] = dotted.split('.').map(Number);
  const bytes = [first * 40 + second];
  for (const arc of rest) {
    const base128 = [arc % 128];
    for (let value = Math.floor(arc / 128); value > 0; value = Math.floor(value / 128))
      base128.unshift(0x80 | (value % 128));
    bytes.push(...base128);
  }
  return tlv(0x06, Buffer.from(bytes));
}

function utcTime(date: Date): Buffer {
  const two = (value: number) => String(value).padStart(2, '0');
  const text = `${two(date.getUTCFullYear() % 100)}${two(date.getUTCMonth() + 1)}${two(date.getUTCDate())}${two(
    date.getUTCHours(),
  )}${two(date.getUTCMinutes())}${two(date.getUTCSeconds())}Z`;
  return tlv(0x17, Buffer.from(text, 'ascii'));
}

const commonName = (name: string) => sequence(set(sequence(oid('2.5.4.3'), utf8(name))));
const extension = (id: string, critical: boolean, value: Buffer) =>
  critical ? sequence(oid(id), yes(), octets(value)) : sequence(oid(id), octets(value));
const ecdsaWithSha256 = () => sequence(oid('1.2.840.10045.4.3.2'));

function toPem(der: Buffer): string {
  const lines = der.toString('base64').match(/.{1,64}/g) ?? [];
  return ['-----BEGIN CERTIFICATE-----', ...lines, '-----END CERTIFICATE-----'].join('\n');
}

interface Issued {
  /** The certificate in PEM, one block, newline-separated, with no trailing newline. */
  pem: string;
  key: KeyObject;
}

interface CertificateRequest {
  subject: string;
  issuer: { subject: string; key: KeyObject } | null;
  ca: boolean;
  /** IPv4 addresses for the subject alternative name. */
  ips?: string[];
  /** DNS names for the subject alternative name. */
  dnsNames?: string[];
}

function issue({ subject, issuer, ca, ips = [], dnsNames = [] }: CertificateRequest): Issued {
  const { publicKey, privateKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
  const now = Date.now();
  const extensions = [extension('2.5.29.19', true, ca ? sequence(yes()) : sequence())];
  // keyCertSign and cRLSign, the bits a certificate authority signs with.
  if (ca) extensions.push(extension('2.5.29.15', true, bits(Buffer.from([0x06]), 1)));
  const names = [
    ...dnsNames.map((name) => tlv(0x82, Buffer.from(name, 'ascii'))),
    ...ips.map((ip) => tlv(0x87, Buffer.from(ip.split('.').map(Number)))),
  ];
  if (names.length > 0) extensions.push(extension('2.5.29.17', false, sequence(...names)));
  const tbs = sequence(
    explicit(0, integer(Buffer.from([2]))),
    integer(randomBytes(12)),
    ecdsaWithSha256(),
    commonName(issuer?.subject ?? subject),
    sequence(utcTime(new Date(now - 60 * 60 * 1000)), utcTime(new Date(now + 24 * 60 * 60 * 1000))),
    commonName(subject),
    publicKey.export({ type: 'spki', format: 'der' }),
    explicit(3, sequence(...extensions)),
  );
  const signature = sign('sha256', tbs, issuer?.key ?? privateKey);
  return { pem: toPem(sequence(tbs, ecdsaWithSha256(), bits(signature))), key: privateKey };
}

export interface TestCertificates {
  /** The certificate authority's certificate, in PEM: what DATABASE_CA_CERT is set to. */
  caPem: string;
  /** Another authority's certificate, which signed none of the server certificates. */
  otherCaPem: string;
  /** A server certificate for 127.0.0.1, signed by the authority, with its key in PEM (held in memory only). */
  loopback: ServerCredentials;
  /** A server certificate signed by the same authority for another address and host name only. */
  otherHost: ServerCredentials;
}

/** A server certificate and its private key, both in PEM. */
export interface ServerCredentials {
  cert: string;
  key: string;
}

const keyPem = (key: KeyObject) => String(key.export({ type: 'pkcs8', format: 'pem' }));

/** Fresh synthetic certificates, valid from an hour ago for a day. */
export function createTestCertificates(): TestCertificates {
  const authority = issue({ subject: 'Media MCP synthetic test CA', issuer: null, ca: true });
  const other = issue({ subject: 'Media MCP synthetic other CA', issuer: null, ca: true });
  const signer = { subject: 'Media MCP synthetic test CA', key: authority.key };
  const loopback = issue({ subject: '127.0.0.1', issuer: signer, ca: false, ips: ['127.0.0.1'] });
  const otherHost = issue({
    subject: 'db.example.test',
    issuer: signer,
    ca: false,
    ips: ['127.0.0.2'],
    dnsNames: ['db.example.test'],
  });
  return {
    caPem: authority.pem,
    otherCaPem: other.pem,
    loopback: { cert: loopback.pem, key: keyPem(loopback.key) },
    otherHost: { cert: otherHost.pem, key: keyPem(otherHost.key) },
  };
}

// --- The proxy ------------------------------------------------------------------------------------------------------

/** What a client opened a connection with: PostgreSQL's TLS request, or anything else (plaintext). */
export type ProxyOpening = 'tls' | 'plaintext';

export interface TlsProxy {
  /** The proxy's port on 127.0.0.1. */
  port: number;
  /** How each connection so far opened, in order. */
  openings: () => ProxyOpening[];
  close: () => Promise<void>;
}

const sslRequestCode = 80877103;

/**
 * A TLS-terminating PostgreSQL proxy on 127.0.0.1. A connection that opens with the TLS request gets `S`, a TLS
 * handshake with `credentials`, and then a plain connection to `target`. A connection that opens with anything
 * else is closed at once, so a client that does not ask for TLS never reaches the database.
 */
export async function startTlsProxy(
  target: { host: string; port: number },
  credentials: ServerCredentials,
): Promise<TlsProxy> {
  const openings: ProxyOpening[] = [];
  const sockets = new Set<Socket>();
  const track = (socket: Socket) => {
    sockets.add(socket);
    socket.once('close', () => sockets.delete(socket));
    return socket;
  };

  const server = createServer((client) => {
    track(client);
    client.on('error', () => client.destroy());
    client.once('data', (first: Buffer) => {
      const asksForTls = first.length === 8 && first.readInt32BE(0) === 8 && first.readInt32BE(4) === sslRequestCode;
      openings.push(asksForTls ? 'tls' : 'plaintext');
      if (!asksForTls) {
        client.destroy();
        return;
      }
      client.write('S');
      const secure = new TLSSocket(client, { isServer: true, cert: credentials.cert, key: credentials.key });
      const upstream = track(netConnect(target.port, target.host));
      const closeBoth = () => {
        secure.destroy();
        upstream.destroy();
      };
      secure.on('error', closeBoth);
      upstream.on('error', closeBoth);
      secure.on('close', closeBoth);
      upstream.on('close', closeBoth);
      secure.pipe(upstream);
      upstream.pipe(secure);
    });
  });

  const port = await new Promise<number>((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      resolve(typeof address === 'object' && address !== null ? address.port : 0);
    });
  });

  return {
    port,
    openings: () => [...openings],
    close: async () => {
      for (const socket of sockets) socket.destroy();
      await new Promise<void>((resolve) => server.close(() => resolve()));
    },
  };
}
