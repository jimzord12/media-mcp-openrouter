---
id: TASK-25.1
title: >-
  Production refuses to start without upload storage settings unless memory
  storage is allowed
status: Done
assignee: []
created_date: '2026-12-10T23:08:54Z'
updated_date: '2026-12-10T23:18:36Z'
labels: []
dependencies: []
parent_task_id: TASK-25
type: feature
ordinal: 99000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 1 of Milestone 3 (TASK-25). Spec 4.2 'B2 storage in fixture mode', bullets 1 and 3. Criterion L4 (its config and startup-refusal parts). Files: shared/src/config.ts, shared/compose.yaml; tests: a new shared/tests/unit/config-storage.spec.ts, and NODE_ENV=test added where existing tests (config.spec.ts, provider.spec.ts, integration/service.spec.ts) meet the new rule. Reading taken (stricter): the refusal holds in production in both provider modes.
Way: Contract First. Way Signals: 1 yes (new env name UPLOAD_STORAGE_ALLOW_MEMORY and the config's uploadStorage shape, used by Task 2, compose.yaml and the runbook); 2 no; 3 yes (what the operator sees when startup is refused: the variable named, never a value); 4 yes; 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 loadConfig builds uploadStorage whenever S3_BUCKET or S3_ENDPOINT is set, in fixture mode as in OpenRouter mode, with the same validation. Proof: shared/tests/unit/config-storage.spec.ts
- [x] #2 With NODE_ENV=production and no storage settings, loadConfig throws config_invalid naming UPLOAD_STORAGE (no value echoed), in either provider mode, unless UPLOAD_STORAGE_ALLOW_MEMORY=true. Proof: the same spec
- [x] #3 UPLOAD_STORAGE_ALLOW_MEMORY accepts only true or false (unset = false); outside production no storage settings is allowed as today. Proof: the same spec
- [x] #4 compose.yaml sets UPLOAD_STORAGE_ALLOW_MEMORY=true on the app service only. Proof: the same spec reads compose.yaml; pnpm run smoke:compose on the owner's machine
- [x] #5 Every existing shared test stays green. Proof: pnpm test and pnpm run test:integration
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
TASK CONTRACT (TASK-25.1, `shared/src/config.ts`, `shared/compose.yaml`), approved by the Team lead on 2026-12-10

No earlier contract is cited: none exists for this code.

**Interface touched**
- `loadConfig(env: Record<string, string | undefined> = process.env): Config` in `shared/src/config.ts`. The signature does not change.
- `Config` keeps its current shape, including `uploadStorage: UploadStorageConfig | null`, where `UploadStorageConfig` is `Readonly<{ bucket; endpoint; region; accessKeyId; secretAccessKey }>`, frozen as today. No new field is added to `Config`, so `UPLOAD_STORAGE_ALLOW_MEMORY` is read only inside `loadConfig`. TASK-25.2 reads `Config.uploadStorage` and nothing else from this Task.
- New environment variable `UPLOAD_STORAGE_ALLOW_MEMORY`, read only by `loadConfig`.
- `loadMigrationConfig` does not change.
- `shared/compose.yaml`: the `app` service's `environment`.
- Errors: every refusal is an `AppError` with code `config_invalid` and status 500, the same shape the existing `parse` throws. The message has the form `Invalid configuration (<NAME>: <code>; ...)`. It names variables and never contains a value from `env`.

Terms:
- **Storage trigger**: `env.S3_BUCKET` or `env.S3_ENDPOINT` is a non-empty string. Both unset or empty means absent. The trigger does not change from today; only the provider-mode condition goes.
- **Production**: the parsed `NODE_ENV` is `production`, which includes `NODE_ENV` unset, because the default `production` stays.

**C1. Storage settings are built in either provider mode.** When the storage trigger holds, `loadConfig` validates the five variables `S3_BUCKET`, `S3_ENDPOINT`, `AWS_REGION`, `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY` with today's rules. On success it returns the same `uploadStorage` object it returns today, with the endpoint reduced to its origin and the object frozen. This holds with `MEDIA_PROVIDER=fake` (or unset) exactly as with `MEDIA_PROVIDER=openrouter`.

**C2. Storage validation errors in fixture mode.** With `MEDIA_PROVIDER=fake` and the storage trigger holding, a missing, empty or invalid storage variable throws `config_invalid`. The message contains that variable's name, for example `S3_ENDPOINT` for `S3_ENDPOINT=invalid`, or `AWS_REGION` when it is unset. The tests pin one case of this; the full matrix is pinned already for OpenRouter mode. At full depth: an invalid `AWS_SECRET_ACCESS_KEY` (for example a value that contains a space) gives a message that contains `AWS_SECRET_ACCESS_KEY` and does not contain the value or any substring of it. A storage error is thrown whatever `NODE_ENV` and `UPLOAD_STORAGE_ALLOW_MEMORY` are: `UPLOAD_STORAGE_ALLOW_MEMORY=true` never suppresses it.

**C3. Without the trigger, ambient AWS variables are ignored.** When `AWS_REGION`, `AWS_ACCESS_KEY_ID` and/or `AWS_SECRET_ACCESS_KEY` are set but the storage trigger does not hold (including `S3_BUCKET=''` and `S3_ENDPOINT=''`), no storage settings are built. The outcome then follows C4 or C5. The rule is the same in both provider modes.

**C4. Production refusal.** In production, when no storage settings were built (the trigger does not hold) and `UPLOAD_STORAGE_ALLOW_MEMORY` is not `true`, `loadConfig` throws `AppError` with code `config_invalid`, status 500 and exactly this message: `Invalid configuration (UPLOAD_STORAGE: required)`
- This holds with `MEDIA_PROVIDER=fake`, with `MEDIA_PROVIDER=openrouter`, and with `NODE_ENV` unset.
- The check runs only after the service variables parse successfully. A configuration with other invalid variables throws today's error for those variables and not this one, so the existing test "names invalid variables without echoing their values" does not change.

**C5. Allowed without storage.** `loadConfig` returns a config with `uploadStorage: null`, and does not throw, when the trigger does not hold and either:
- (a) `NODE_ENV` is `development` or `test`, whatever `UPLOAD_STORAGE_ALLOW_MEMORY` is (as long as it is valid, C6); or
- (b) the config is production and `UPLOAD_STORAGE_ALLOW_MEMORY=true`.
In both provider modes, `UPLOAD_STORAGE_ALLOW_MEMORY=true` only permits running without storage. With the trigger holding, storage settings are built as in C1.

**C6. Values of `UPLOAD_STORAGE_ALLOW_MEMORY`.**
- Accepted: exactly `true` or `false`.
- Unset or the empty string means `false`. Under that reading an empty value fails closed in production.
- Any other value, for example `TRUE`, `1`, `yes` or ` true`, throws `config_invalid` with a message that contains `UPLOAD_STORAGE_ALLOW_MEMORY` and not the value.
- The value is validated in every `NODE_ENV` and provider mode, as part of the service variables, so an invalid value is reported together with other invalid service variables, and before C4.

**C7. The migration config is unchanged.** `loadMigrationConfig` has no `uploadStorage` property and never applies C4 or C6. With `NODE_ENV=production`, no `S3_*` variables, and `UPLOAD_STORAGE_ALLOW_MEMORY` unset or set to an invalid value, `loadMigrationConfig({ DATABASE_URL, ... })` succeeds.

**C8. compose.yaml.**
- `shared/compose.yaml` sets `UPLOAD_STORAGE_ALLOW_MEMORY: "true"` (a quoted string) in `services.app.environment`, in the block after `<<: *app-env`.
- The name `UPLOAD_STORAGE_ALLOW_MEMORY` appears nowhere else in the file: not in the `x-app` anchor, not in the `&app-env` mapping, and not in the `migrate` service.
- No other part of the file changes.
- Context: compose sets no `NODE_ENV`, so the image's `NODE_ENV=production` applies.
- No YAML parser is among the dependencies, so the test reads the file as text: it finds the line `UPLOAD_STORAGE_ALLOW_MEMORY: "true"` exactly once, after the line `  app:`, and the name occurs only once in the file.

**C9. Changes to existing expectations.** Existing tests that meet the new rule get `NODE_ENV: 'test'`. The only other changes:
- `shared/tests/unit/config.spec.ts`: the shared `required` fixture gets `NODE_ENV: 'test'`; in "applies fixture-safe defaults", `nodeEnv: 'production'` becomes `nodeEnv: 'test'` (the production default is pinned by C4's unset-`NODE_ENV` case in the new spec); "ignores injected or incomplete S3 settings in fixture mode" is removed (its replacement lives in `config-storage.spec.ts`); all other expectations stay, including the ambient-AWS and empty-`S3_*` cases, which still hold outside production by C3 and C5(a).
- `shared/tests/unit/provider.spec.ts`, "reads a loaded configuration": add `NODE_ENV: 'test'`. Nothing else changes.
- `shared/tests/integration/service.spec.ts`, the `loadConfig` call: add `NODE_ENV: 'test'`. Nothing else changes.

Context, not a clause: `createUploadObjectStore` still returns the in-memory store whenever `mediaProvider === 'fake'` until TASK-25.2. The new spec tests only `loadConfig`, `loadMigrationConfig` and compose.yaml.

**Criteria to clauses**
- #1: C1, C2, C3
- #2: C4, C5(b), C2
- #3: C6, C5(a), C3
- #4: C8
- #5: C9, C7
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit bc7a57c59448e085621cf08fe3587c9bb9136fc3, 2026-12-10T23:09Z (UTC).

Referee Rounds: 1 (green, joined at 424d07f on TASK-25.1-referee). Tests shown failing at bc7a57c: 29 of 42 new tests failed for want of the code; the 13 passing keep today's behaviour. Criterion 4's Compose smoke part runs at Milestone level on the owner's machine.
<!-- SECTION:NOTES:END -->
