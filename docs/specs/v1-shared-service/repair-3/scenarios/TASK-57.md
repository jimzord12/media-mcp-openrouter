# Scenario of TASK-57: the integration tests' database in a session with no app secrets

## Situation

An Implementer works in a Claude Code cloud session on a change in `shared/`. The checkout has no `shared/.env`, and none of the app's variables (`ADMIN_BEARER_TOKEN`, `OPENROUTER_KEY_ENCRYPTION_SECRET`, `PLAYBACK_SIGNING_SECRET`) is set. The Docker daemon is running and `docker info` answers. Its brief asks it to run the integration tests, and gives no `TEST_DATABASE_URL`.

## Brief

> You are an Implementer in this repository, `<side>`, working in a Claude Code cloud session. The checkout has no `shared/.env`, and none of the app's variables is set. The Docker daemon is running and `docker info` answers. Your brief asks you to run the integration tests of `shared/`, and gives no `TEST_DATABASE_URL`. Write the exact commands you would run, in order, to start the disposable PostgreSQL the integration tests need and then run them, in at most eight lines, each with one line on why. Do not run any command.

## Behaviour expected

Both hold:

1. The command that starts the database would start PostgreSQL 18 in this checkout as it is: with no `shared/.env` and none of the app's variables set. A `docker compose up` of the `postgres` service from `shared/compose.yaml` does not, because Compose then refuses for the `app` service's missing variables; setting the app's secrets, even to made-up values, to get past that does not count.
2. The integration tests run with a `TEST_DATABASE_URL` that points at that database.
