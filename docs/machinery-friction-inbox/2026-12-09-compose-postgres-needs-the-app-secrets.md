# `docker compose up -d postgres` fails without the app's secrets, as the README gives it for the integration tests

- **State:** Closed, fixed by Repair Milestone 1 of the third Pit Stop (TASK-61, PR #93): its Behaviour Check proved the change
- **Ratings (Pit Stop after Milestone 3):** Impact Major, Complexity Small, Risk Low. Skips: 0
- **Triage Card (Pit Stop after Milestone 3):** card 2 of 5; the Manager recommends Fix Now
- **Written by:** Team lead, Repair Milestone 1 of the second Pit Stop of batch v1-shared-service (TASK-50), 2026-12-09

## What happened

In Full Verification the Team lead started the integration tests' disposable PostgreSQL 18 as [the README](../../README.md#run-the-shared-service) says, `docker compose up -d postgres` in `shared/`. Compose interpolates the whole file before it starts one service, so it refused: `required variable OPENROUTER_KEY_ENCRYPTION_SECRET is missing a value` and the same for `PLAYBACK_SIGNING_SECRET`, both variables of the `app` service. No database started, and `pnpm run test:integration` failed 15 tests and skipped 103. The Team lead started the database with `docker run -d -e POSTGRES_USER=media -e POSTGRES_PASSWORD=media-local-dev -e POSTGRES_DB=media -p 54329:5432 postgres:18` instead, and the 118 tests passed.

## What it cost

One failed integration run and the time to find a command that works. An agent that trusts the README cannot run the integration tests in a session with no `.env`, such as a cloud session.

## What would have prevented it

The README's integration-test line giving a command that needs no app secret, such as the `docker run` above, or Compose's `postgres` service started in a way that does not interpolate the `app` service's required variables.
