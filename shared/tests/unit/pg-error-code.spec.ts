import { DrizzleQueryError } from 'drizzle-orm/errors';
import pg from 'pg';
import { describe, expect, it } from 'vitest';
import { errorField, pgErrorCode, pgErrorCodes } from '../../src/db/errors.ts';
import { AppError } from '../../src/errors.ts';

/** The error pg raises for a server error response, with its SQLSTATE `code`. */
function databaseError(code: string, constraint?: string): pg.DatabaseError {
  const error = new pg.DatabaseError('server error', 0, 'error');
  error.code = code;
  if (constraint !== undefined) error.constraint = constraint;
  return error;
}

/** `innermost` as the `links`-th link of a chain: `links - 1` plain errors wrap it, the first one outermost. */
function chainWithLink(innermost: Error, links: number): Error {
  let current: Error = innermost;
  for (let wrapper = 1; wrapper < links; wrapper++) current = new Error(`wrapper ${wrapper}`, { cause: current });
  return current;
}

describe('pgErrorCodes', () => {
  it('names the SQLSTATE codes the service tells apart', () => {
    expect(pgErrorCodes).toEqual({
      uniqueViolation: '23505',
      foreignKeyViolation: '23503',
      checkViolation: '23514',
      notNullViolation: '23502',
    });
  });
});

describe('pgErrorCode', () => {
  it('returns the code of a pg.DatabaseError', () => {
    expect(pgErrorCode(databaseError('23505'))).toBe('23505');
  });

  it('returns the code of the pg.DatabaseError that a DrizzleQueryError wraps', () => {
    const query = new DrizzleQueryError('insert into users ...', [], databaseError('23503'));
    expect(pgErrorCode(query)).toBe('23503');
  });

  it("skips an outer application error's own non-PostgreSQL code and returns the inner code", () => {
    const query = new DrizzleQueryError('insert into users ...', [], databaseError('23503'));
    const wrapped = new AppError('conflict', 'A user with this label already exists', { status: 409, cause: query });
    expect(wrapped.code).toBe('conflict');
    expect(pgErrorCode(wrapped)).toBe('23503');
  });

  it.each(['23505', 'ECONNREFUSED'])(
    'returns null for an Error that is not a pg.DatabaseError, with code %s',
    (code) => {
      const error = Object.assign(new Error('not from the server'), { code });
      expect(pgErrorCode(error)).toBeNull();
    },
  );

  it('returns null for a code-carrying Error that is not a pg.DatabaseError, wrapped by a DrizzleQueryError', () => {
    const cause = Object.assign(new Error('connect ECONNREFUSED 127.0.0.1:5432'), { code: 'ECONNREFUSED' });
    expect(pgErrorCode(new DrizzleQueryError('select 1', [], cause))).toBeNull();
  });

  it.each([
    { name: 'undefined', value: undefined },
    { name: 'null', value: null },
    { name: 'a string', value: '23505' },
    { name: 'a plain Error', value: new Error('plain') },
  ])('returns null for $name', ({ value }) => {
    expect(pgErrorCode(value)).toBeNull();
  });

  it('returns null, and returns, for an error whose cause is itself', () => {
    const looped = new Error('looped');
    looped.cause = looped;
    expect(pgErrorCode(looped)).toBeNull();
  });

  it('returns null, and returns, for a two-link cycle with no pg.DatabaseError in it', () => {
    const first = new Error('first');
    const second = new Error('second', { cause: first });
    first.cause = second;
    expect(pgErrorCode(first)).toBeNull();
  });

  it('returns the code of a pg.DatabaseError that is the 10th link of the chain', () => {
    const chain = chainWithLink(databaseError('23514'), 10);
    expect(pgErrorCode(chain)).toBe('23514');
  });

  it('returns null when the pg.DatabaseError is the 11th link of the chain', () => {
    const chain = chainWithLink(databaseError('23514'), 11);
    expect(pgErrorCode(chain)).toBeNull();
  });

  it('stops at the first link that is not a non-null object', () => {
    const chain = new Error('outer', { cause: 'a string cause' });
    expect(pgErrorCode(chain)).toBeNull();
  });

  it('returns the outermost PostgreSQL code when two links carry one', () => {
    const inner = databaseError('23503');
    const outer = databaseError('23505');
    outer.cause = inner;
    expect(pgErrorCode(outer)).toBe('23505');
  });
});

describe('errorField', () => {
  it('returns a link’s own string code, whatever raised it', () => {
    expect(errorField(Object.assign(new Error('refused'), { code: 'ECONNREFUSED' }), 'code')).toBe('ECONNREFUSED');
    expect(errorField(new AppError('internal', 'failed'), 'code')).toBe('internal');
    expect(errorField(databaseError('23505'), 'code')).toBe('23505');
  });

  it('returns a link’s own string constraint', () => {
    expect(errorField(databaseError('23505', 'users_label_unique'), 'constraint')).toBe('users_label_unique');
  });

  it('returns null for a field that is not a string', () => {
    expect(errorField(Object.assign(new Error('numeric'), { code: 23505 }), 'code')).toBeNull();
    expect(errorField(Object.assign(new Error('numeric'), { constraint: 7 }), 'constraint')).toBeNull();
  });

  it('returns null for an absent field', () => {
    expect(errorField(new Error('plain'), 'code')).toBeNull();
    expect(errorField(databaseError('23505'), 'constraint')).toBeNull();
  });

  it.each([
    { name: 'undefined', value: undefined },
    { name: 'a string', value: '23505' },
  ])('returns null for $name', ({ value }) => {
    expect(errorField(value, 'code')).toBeNull();
    expect(errorField(value, 'constraint')).toBeNull();
  });

  it('walks no chain: a wrapper without its own field gives null though its cause has one', () => {
    const query = new DrizzleQueryError('insert into users ...', [], databaseError('23505', 'users_label_unique'));
    expect(errorField(query, 'code')).toBeNull();
    expect(errorField(query, 'constraint')).toBeNull();
  });
});
