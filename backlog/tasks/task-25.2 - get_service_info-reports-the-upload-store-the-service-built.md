---
id: TASK-25.2
title: get_service_info reports the upload store the service built
status: Done
assignee: []
created_date: '2026-12-10T23:08:55Z'
updated_date: '2026-12-10T23:26:05Z'
labels: []
dependencies: []
parent_task_id: TASK-25
type: feature
ordinal: 100000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 2 of Milestone 3 (TASK-25). Spec 4.2 'B2 storage in fixture mode', bullets 2 and 4. Criterion L4 (its store-selection and get_service_info parts). Files: shared/src/uploads/objects.ts, shared/src/service.ts, shared/src/mcp/server.ts, shared/src/app.ts; tests: a new shared/tests/unit/upload-store-selection.spec.ts and a new shared/tests/integration/service-info-storage.spec.ts. The value is read from the store built, not the config, so the smoke spec's injected double can report s3 (Task 7). Depends on Task 1.
Way: Contract First. Way Signals: 1 yes (a tool's output schema, read by smoke check 6, and createService's injection point, used by Task 7); 2 no; 3 no; 4 yes; 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 createUploadObjectStore returns the S3 store whenever storage settings exist, in either provider mode; without them the in-memory store in fixture mode and the refusing store in OpenRouter mode. Proof: shared/tests/unit/upload-store-selection.spec.ts
- [x] #2 Each store reports its kind: s3, memory, or none for the refusing store. Proof: the same spec
- [x] #3 createService accepts an injected upload object store and uses it in place of the one it would build. Proof: shared/tests/integration/service-info-storage.spec.ts
- [x] #4 get_service_info returns upload_storage beside provider_mode, from the store the service uses. Proof: the same integration spec, fixture mode with and without storage settings and with an injected s3 double
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
TASK CONTRACT (TASK-25.2, `shared/src/uploads/objects.ts`, `shared/src/service.ts`, `shared/src/app.ts`, `shared/src/mcp/server.ts`), approved by the Team lead on 2026-12-10

**Earlier clauses cited (context only, no new test):** TASK-25.1 C1 (`loadConfig` builds `Config.uploadStorage` whenever the storage trigger holds, in either provider mode) and TASK-25.1 C4 (production without storage settings refuses to start unless `UPLOAD_STORAGE_ALLOW_MEMORY=true`). This Task reads `Config.uploadStorage` and `Config.mediaProvider` only.

`shared/src/uploads/service.ts` does not change: the kind travels from the store to `get_service_info` through `createService` and `createApp`, not through the `UploadService`, so the upload service and its stubs stay as they are.

**Interface touched**

- New in `shared/src/uploads/objects.ts`: `export type UploadStorageKind = 's3' | 'memory' | 'none';`
- `UploadObjectStore` gains one required field: `readonly kind: UploadStorageKind`. Its other members, `namespace` among them, keep their shapes and values: the S3 store's namespace stays `'s3:' + sha256-hex`, the in-memory store's stays `'fake'`, the refusing store's stays `null`. The kind is a separate field and is never derived from `namespace`.
- `createS3UploadObjectStore(storage, requestHandler?)`, `createFakeUploadObjectStore()` and `createUploadObjectStore(config: Pick<Config, 'mediaProvider' | 'uploadStorage'>)`: signatures unchanged.
- `ServiceResources` in `shared/src/service.ts` gains `uploadObjects?: UploadObjectStore`. `createService(config, resources)` keeps its signature and its return value `{ app, uploads }`.
- `AppDependencies` in `shared/src/app.ts` gains a required `uploadStorage: UploadStorageKind`. `McpDependencies` in `shared/src/mcp/server.ts` gains a required `uploadStorage: UploadStorageKind`; `createApp` passes `deps.uploadStorage` into it unchanged.
- `get_service_info`'s result gains `upload_storage`. Its input schema and annotations do not change. Its description becomes: `Report the Media MCP service name, version, whether generation runs against the fake provider or OpenRouter, and which upload storage it uses.`
- Errors: none new. Building a store never contacts storage; the refusing store's refusals stay as they are (`AppError` `not_ready`, 503, exposed).

**C1. Store selection.** `createUploadObjectStore(config)` returns:
- with `config.uploadStorage` non-null, in either provider mode (`'fake'` or `'openrouter'`): the S3 store built from those settings, the same as `createS3UploadObjectStore(config.uploadStorage)`: `kind` `'s3'`, and `namespace` equal to `createS3UploadObjectStore(config.uploadStorage).namespace`;
- with `uploadStorage: null` and `mediaProvider: 'fake'`: the in-memory store: `kind` `'memory'`, `namespace` `'fake'`;
- with `uploadStorage: null` and `mediaProvider: 'openrouter'`: the refusing store: `kind` `'none'`, `namespace` `null`, and every call refuses as today.
Each call returns a new store; two in-memory stores share no objects (as today).

**C2. Each store reports its kind.** `createS3UploadObjectStore(storage).kind` is `'s3'`; `createFakeUploadObjectStore().kind` is `'memory'`; the refusing store's `kind` is `'none'` (C1, third case).

**C3. createService uses an injected store.** When `resources.uploadObjects` is given, `createService` does not build a store from the config: it hands that exact object to `createUploadService`, so the service's uploads read and write through it (for example, saving an upload through the returned `uploads` calls the injected store's `put`, and the upload's stored namespace is the injected store's `namespace`). When it is not given, `createService` uses `createUploadObjectStore(config)` as today. `main.ts` passes none.

**C4. get_service_info reports the store the service uses.** `createService` passes `uploadStorage: store.kind` to `createApp`, where `store` is the same object it gives `createUploadService` (the injected one when given, by C3). `get_service_info` returns, as `structuredContent` and, as today, as the JSON text of its text content, exactly `{ name: 'media-mcp-shared', version: '0.1.0', provider_mode: <config.mediaProvider>, upload_storage: <deps.uploadStorage> }`, keys in that order. Cases whose outcome differs, each through `createService` with `loadConfig` in fixture mode outside production (`NODE_ENV: 'test'`) and the test database:
- no storage settings, no injected store: `upload_storage: 'memory'`;
- the five storage settings (synthetic values; nothing contacts storage): `upload_storage: 's3'`;
- no storage settings, and an injected double that keeps bytes in memory and has `kind: 's3'` (for example `{ ...createFakeUploadObjectStore(), kind: 's3', namespace: <any 's3:' string> }`): `upload_storage: 's3'`. The report follows the store, not the config.
In every case `provider_mode` is `'fake'`.

**C5. Test support.** `buildTestApp` in `shared/tests/support/app.ts` supplies `uploadStorage: 'memory'` by default (its config is fixture mode without storage); an override replaces it.

**Existing tests whose expectations change**
- `shared/tests/unit/app.spec.ts`, "serves server/discover negotiation and tool calls as the signed-in user" (line 123): the expected `structuredContent` becomes `{ name: 'media-mcp-shared', version: '0.1.0', provider_mode: 'fake', upload_storage: 'memory' }`. The text-content check stays.
- `shared/tests/unit/upload-objects.spec.ts`, "identifies the storage target by backend, normalized endpoint and bucket across credential rotations": the three lines that build `createUploadObjectStore({ mediaProvider: 'fake', uploadStorage: storage })` and expect the fake namespace (lines 260-262) are removed; C1 now pins selection in `upload-store-selection.spec.ts`. The `openrouter`/`null` line stays.
- Same file, "gives fake mode its own deterministic private versions even with S3 configurations present": builds its store with `createUploadObjectStore({ mediaProvider: 'fake', uploadStorage: null })` and is renamed "gives fixture mode without storage its own deterministic private versions"; its body otherwise stays.
- Nothing else changes: the store literals in `upload-lifecycle.spec.ts` spread an existing store, so they carry a `kind`.

**Where the tests go**
- `shared/tests/unit/upload-store-selection.spec.ts`: C1, C2 (storage values from `shared/tests/support/config.ts`'s `storage` are env names; the unit test builds an `UploadStorageConfig` object directly or through `loadConfig`).
- `shared/tests/integration/service-info-storage.spec.ts`: C3, C4, with `required` and `storage` from `shared/tests/support/config.ts`, a user created through `/admin/users`, and `connectClient` from `shared/tests/support/mcp.ts`.

**Criteria to clauses**
- #1: C1
- #2: C2, C1
- #3: C3
- #4: C4 (C5 keeps the unit app tests building)
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit f616f5167b045b01857fe560c44b14a9296e551b, 2026-12-10T23:18Z (UTC).

Referee Rounds: 1 (green, joined at 763850f; integration run twice on one database, both green). Tests shown failing at f616f51: 12 of the new tests and the changed app.spec test failed for want of the code; 3 'as today' tests passed.
<!-- SECTION:NOTES:END -->
