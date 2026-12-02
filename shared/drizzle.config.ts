import { defineConfig } from 'drizzle-kit';

// The shared target keeps its own PostgreSQL journal. The Sites Worker's SQLite journal stays in ../drizzle.
export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/schema.ts',
  out: './migrations',
  migrations: { schema: 'drizzle', table: '__drizzle_migrations' },
});
