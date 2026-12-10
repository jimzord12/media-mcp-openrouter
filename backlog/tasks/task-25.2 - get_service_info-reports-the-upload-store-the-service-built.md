---
id: TASK-25.2
title: get_service_info reports the upload store the service built
status: To Do
assignee: []
created_date: '2026-12-10T23:08:55Z'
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
- [ ] #1 createUploadObjectStore returns the S3 store whenever storage settings exist, in either provider mode; without them the in-memory store in fixture mode and the refusing store in OpenRouter mode. Proof: shared/tests/unit/upload-store-selection.spec.ts
- [ ] #2 Each store reports its kind: s3, memory, or none for the refusing store. Proof: the same spec
- [ ] #3 createService accepts an injected upload object store and uses it in place of the one it would build. Proof: shared/tests/integration/service-info-storage.spec.ts
- [ ] #4 get_service_info returns upload_storage beside provider_mode, from the store the service uses. Proof: the same integration spec, fixture mode with and without storage settings and with an injected s3 double
<!-- AC:END -->
