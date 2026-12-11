import { describe, expect, expectTypeOf, it } from 'vitest';
import { type ConnectionCheckFailure, classifyConnectionError } from '../../src/db/check.ts';
import { AppError } from '../../src/errors.ts';

// classifyConnectionError (TASK-25.4 C6): the class the migration entry point's `--check` mode writes for a
// failure. Every error here is synthetic.

/** An Error carrying `code`, as Node and pg set it. */
function coded(code: unknown, message = 'synthetic failure', options?: ErrorOptions): Error {
  return Object.assign(new Error(message, options), { code });
}

describe('classifyConnectionError', () => {
  it('gives config_invalid for an AppError with code config_invalid', () => {
    const error = new AppError('config_invalid', 'Invalid configuration (DATABASE_URL: invalid_url)', { status: 500 });
    expect(classifyConnectionError(error)).toBe('config_invalid');
  });

  it('gives unexpected_error for an AppError with another code', () => {
    expect(classifyConnectionError(new AppError('internal', 'synthetic'))).toBe('unexpected_error');
  });

  it.each([
    'SELF_SIGNED_CERT_IN_CHAIN',
    'DEPTH_ZERO_SELF_SIGNED_CERT',
    'UNABLE_TO_GET_ISSUER_CERT_LOCALLY',
    'CERT_HAS_EXPIRED',
    'ERR_TLS_CERT_ALTNAME_INVALID',
    'UNABLE_TO_VERIFY_LEAF_SIGNATURE',
  ])('gives tls_certificate for code %s', (code) => {
    expect(classifyConnectionError(coded(code))).toBe('tls_certificate');
  });

  it('gives tls_not_supported for pg’s message when the server refuses TLS', () => {
    expect(classifyConnectionError(new Error('The server does not support SSL connections'))).toBe('tls_not_supported');
  });

  it.each(['ERR_SSL_WRONG_VERSION_NUMBER', 'ERR_TLS_HANDSHAKE_TIMEOUT'])('gives tls_failed for code %s', (code) => {
    expect(classifyConnectionError(coded(code))).toBe('tls_failed');
  });

  it.each(['28P01', '28000'])('gives authentication_failed for SQLSTATE %s', (code) => {
    expect(classifyConnectionError(coded(code))).toBe('authentication_failed');
  });

  it('gives database_not_found for SQLSTATE 3D000', () => {
    expect(classifyConnectionError(coded('3D000'))).toBe('database_not_found');
  });

  it.each(['ENOTFOUND', 'EAI_AGAIN'])('gives host_not_found for code %s', (code) => {
    expect(classifyConnectionError(coded(code))).toBe('host_not_found');
  });

  it('gives connection_refused for code ECONNREFUSED', () => {
    expect(classifyConnectionError(coded('ECONNREFUSED'))).toBe('connection_refused');
  });

  it('gives timeout for code ETIMEDOUT', () => {
    expect(classifyConnectionError(coded('ETIMEDOUT'))).toBe('timeout');
  });

  it.each(['Connection terminated due to connection timeout', 'timeout exceeded when trying to connect'])(
    'gives timeout for the message "%s"',
    (message) => {
      expect(classifyConnectionError(new Error(message))).toBe('timeout');
    },
  );

  it('follows the cause, as when drizzle wraps pg’s error', () => {
    const wrapped = new Error('Failed query: select 1', { cause: coded('3D000') });
    expect(classifyConnectionError(wrapped)).toBe('database_not_found');
  });

  it('reads each entry of an AggregateError', () => {
    const error = new AggregateError([coded('ENETUNREACH'), coded('ECONNREFUSED')], 'synthetic aggregate');
    expect(classifyConnectionError(error)).toBe('connection_refused');
  });

  it('reads AggregateError entries one level deep only', () => {
    const inner = new AggregateError([coded('ECONNREFUSED')], 'inner aggregate');
    expect(classifyConnectionError(new AggregateError([inner], 'outer aggregate'))).toBe('unexpected_error');
  });

  it('takes the first class in the table that any link matches, not the first link that matches', () => {
    const error = coded('ECONNRESET', 'synthetic failure', { cause: coded('SELF_SIGNED_CERT_IN_CHAIN') });
    expect(classifyConnectionError(error)).toBe('tls_certificate');
  });

  /** A chain of `length` links whose last link has code ECONNREFUSED. */
  function chain(length: number): Error {
    let error: Error = coded('ECONNREFUSED');
    for (let link = 1; link < length; link++) error = new Error(`link ${length - link}`, { cause: error });
    return error;
  }

  it('reads the 10th link of a chain', () => {
    expect(classifyConnectionError(chain(10))).toBe('connection_refused');
  });

  it('reads no more than 10 links: a match only at the 11th gives unexpected_error', () => {
    expect(classifyConnectionError(chain(11))).toBe('unexpected_error');
  });

  it('stops on an error that is its own cause', () => {
    const error = new Error('loop');
    error.cause = error;
    expect(classifyConnectionError(error)).toBe('unexpected_error');
  });

  it('counts a code only when it is a string', () => {
    expect(classifyConnectionError(coded(28000))).toBe('unexpected_error');
  });

  it('counts a string code on a link that is not an Error', () => {
    expect(classifyConnectionError({ code: 'ECONNREFUSED' })).toBe('connection_refused');
  });

  it('counts a message only on a link that is an Error', () => {
    expect(classifyConnectionError({ message: 'The server does not support SSL connections' })).toBe(
      'unexpected_error',
    );
  });

  it.each([
    ['a string', 'a string'],
    ['null', null],
    ['undefined', undefined],
    ['a plain Error', new Error('x')],
  ])('gives unexpected_error for %s', (_name, value) => {
    expect(classifyConnectionError(value)).toBe('unexpected_error');
  });

  it('K4: migration_rights is a class, but never one an error gives: permission denied (42501) is unexpected_error', () => {
    // The class list (a type: `pnpm run typecheck` checks it). migration_rights comes only from a reading (K3).
    expectTypeOf<'migration_rights'>().toExtend<ConnectionCheckFailure>();
    expect(classifyConnectionError(coded('42501', 'permission denied for database'))).toBe('unexpected_error');
    const wrapped = new Error('Failed query: create schema', { cause: coded('42501', 'permission denied for schema') });
    expect(classifyConnectionError(wrapped)).toBe('unexpected_error');
  });
});
