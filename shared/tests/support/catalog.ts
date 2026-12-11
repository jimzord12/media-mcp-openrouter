import pg from 'pg';

// What the `--check` specs share (TASK-25.4, TASK-65.3): what a database holds, read through a connection of its
// own, and an output that collects what runConnectionCheck writes.

interface CatalogSnapshot {
  schemas: string[];
  relations: unknown[];
  columns: unknown[];
  migrations: unknown[] | null;
}

/** What a database holds, read through a connection of its own. */
async function catalogSnapshot(databaseUrl: string): Promise<CatalogSnapshot> {
  const client = new pg.Client({ connectionString: databaseUrl });
  await client.connect();
  try {
    const schemas = await client.query<{ name: string }>(
      `select nspname as name from pg_namespace
       where nspname not in ('pg_catalog', 'information_schema')
         and nspname not like 'pg\\_toast%' and nspname not like 'pg\\_temp%'
       order by 1`,
    );
    const names = schemas.rows.map((row) => row.name);
    const relations = await client.query(
      `select n.nspname as schema, c.relname as relation, c.relkind as kind
       from pg_class c join pg_namespace n on n.oid = c.relnamespace
       where n.nspname = any($1::text[]) order by 1, 2, 3`,
      [names],
    );
    const columns = await client.query(
      `select table_schema, table_name, column_name, data_type from information_schema.columns
       where table_schema = any($1::text[]) order by 1, 2, 3, 4`,
      [names],
    );
    const present = await client.query<{ present: boolean }>(
      `select to_regclass('drizzle.__drizzle_migrations') is not null as present`,
    );
    const migrations = present.rows[0]?.present
      ? (
          await client.query(
            'select id, hash, created_at::text as created_at from drizzle.__drizzle_migrations order by id',
          )
        ).rows
      : null;
    return { schemas: names, relations: relations.rows, columns: columns.rows, migrations };
  } finally {
    await client.end();
  }
}

/** Collects what runConnectionCheck writes. */
function collectingOutput() {
  const written = { stdout: '', stderr: '' };
  return {
    written,
    output: {
      stdout: (text: string) => {
        written.stdout += text;
      },
      stderr: (text: string) => {
        written.stderr += text;
      },
    },
  };
}

export { type CatalogSnapshot, catalogSnapshot, collectingOutput };
