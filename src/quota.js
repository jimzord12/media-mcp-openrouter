export const maxVideoBytes = 24 * 1024 * 1024;
export const maxStorageBytes = 9_000_000_000;
const operations = {class_a: 900_000, class_b: 9_000_000};

export function allowance(value, limit) {
  if (value === undefined || value === '') return limit;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed >= 0 ? Math.max(0, limit - parsed) : 0;
}

export function storageLimit(env) {
  return allowance(env.MEDIA_R2_OTHER_BYTES, maxStorageBytes);
}

export async function counted(env, kind, now, operation) {
  const limit = allowance(env[kind === 'class_a' ? 'MEDIA_R2_OTHER_CLASS_A' : 'MEDIA_R2_OTHER_CLASS_B'], operations[kind]);
  if (!limit) throw new Error('Storage operation allowance exhausted.');
  const month = new Date(now).toISOString().slice(0, 7);
  const result = await env.DB.prepare(`INSERT INTO media_usage(billing_month,${kind}) VALUES(?,1)
    ON CONFLICT(billing_month) DO UPDATE SET ${kind} = ${kind} + 1 WHERE ${kind} < ?`)
    .bind(month, limit).run();
  if (!result.meta.changes) throw new Error('Storage operation allowance exhausted.');
  return operation();
}
