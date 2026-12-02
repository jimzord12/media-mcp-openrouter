// Runs once before the integration project. A missing database must fail the run:
// skipping would let a misconfigured CI job report the migration checks as passed.
export default function requireDatabase(): void {
  if (!process.env.TEST_DATABASE_URL) {
    throw new Error(
      'TEST_DATABASE_URL is not set. Point it at a disposable PostgreSQL 18 server to run the integration tests.',
    );
  }
}
