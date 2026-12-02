# Test helpers are copied between spec files

- **Status:** done (first slice of TASK-6, merged in pull request 9)
- **Raised by:** architecture reviewer, health review, 2026-12-02
- **Decided by:** manager, 2026-12-02, recorded on TASK-6 as its first slice
- **Seen again:** 2026-12-02, manager, `shared/tests/unit/shutdown.spec.ts` needed its own copy of the user stub and the MCP client setup

## Problem

Log capture, the stub user service, the test app builder, the MCP client connection and the raw `initialize` body each exist in two or three files under `shared/tests/`. Every new spec file copies them again, and a change to `createApp`'s dependencies has to be made in each copy.

## Proposal

Extract `shared/tests/support/` with `captureLog()`, `buildTestApp(overrides)`, `connectClient(app, token, mode)` and `initializeRequest`, and use them from the existing spec files. Leave `scripts/compose-smoke.mjs` standalone, because it must run without the test setup.
