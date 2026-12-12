import { describe, expect, it } from 'vitest';
import { loadConfig } from '../../src/config.ts';
import { failureOf, refusalOf, required } from '../support/config.ts';

describe('loadConfig generation limits', () => {
  it('defaults to one active video job for each user and five in total', () => {
    const config = loadConfig(required);
    expect(config.generationLimitPerUser).toBe(1);
    expect(config.generationLimitTotal).toBe(5);
  });

  it('reads both limits as numbers', () => {
    const config = loadConfig({ ...required, GENERATION_LIMIT_PER_USER: '2', GENERATION_LIMIT_TOTAL: '3' });
    expect([config.generationLimitPerUser, config.generationLimitTotal]).toEqual([2, 3]);
  });

  it('accepts a total equal to the per-user limit', () => {
    const config = loadConfig({ ...required, GENERATION_LIMIT_PER_USER: '3', GENERATION_LIMIT_TOTAL: '3' });
    expect([config.generationLimitPerUser, config.generationLimitTotal]).toEqual([3, 3]);
  });

  it('refuses a total below the per-user limit, naming GENERATION_LIMIT_TOTAL', () => {
    const refusal = refusalOf(() =>
      loadConfig({ ...required, GENERATION_LIMIT_PER_USER: '3', GENERATION_LIMIT_TOTAL: '2' }),
    );
    expect(refusal).toMatchObject({ code: 'config_invalid', status: 500 });
    expect(refusal.message).toMatch(/^Invalid configuration \(/);
    expect(refusal.message).toContain('GENERATION_LIMIT_TOTAL');
  });

  it('compares a per-user limit set alone with the default total', () => {
    expect(loadConfig({ ...required, GENERATION_LIMIT_PER_USER: '5' }).generationLimitTotal).toBe(5);
    expect(failureOf(() => loadConfig({ ...required, GENERATION_LIMIT_PER_USER: '6' }))).toContain(
      'GENERATION_LIMIT_TOTAL',
    );
  });

  it.each([
    ['GENERATION_LIMIT_PER_USER', '0'],
    ['GENERATION_LIMIT_TOTAL', '0'],
    ['GENERATION_LIMIT_PER_USER', '-1'],
    ['GENERATION_LIMIT_PER_USER', '1.5'],
    ['GENERATION_LIMIT_TOTAL', 'many'],
  ])('refuses %s=%j, naming the variable and not the value', (variable, value) => {
    const refusal = refusalOf(() => loadConfig({ ...required, [variable]: value }));
    expect(refusal).toMatchObject({ code: 'config_invalid', status: 500 });
    expect(refusal.message).toContain(variable);
    if (value === 'many') expect(refusal.message).not.toContain(value);
  });
});
