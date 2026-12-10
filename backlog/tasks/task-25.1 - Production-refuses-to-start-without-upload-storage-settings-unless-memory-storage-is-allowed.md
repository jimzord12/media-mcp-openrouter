---
id: TASK-25.1
title: >-
  Production refuses to start without upload storage settings unless memory
  storage is allowed
status: To Do
assignee: []
created_date: '2026-12-10T23:08:54Z'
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
- [ ] #1 loadConfig builds uploadStorage whenever S3_BUCKET or S3_ENDPOINT is set, in fixture mode as in OpenRouter mode, with the same validation. Proof: shared/tests/unit/config-storage.spec.ts
- [ ] #2 With NODE_ENV=production and no storage settings, loadConfig throws config_invalid naming UPLOAD_STORAGE (no value echoed), in either provider mode, unless UPLOAD_STORAGE_ALLOW_MEMORY=true. Proof: the same spec
- [ ] #3 UPLOAD_STORAGE_ALLOW_MEMORY accepts only true or false (unset = false); outside production no storage settings is allowed as today. Proof: the same spec
- [ ] #4 compose.yaml sets UPLOAD_STORAGE_ALLOW_MEMORY=true on the app service only. Proof: the same spec reads compose.yaml; pnpm run smoke:compose on the owner's machine
- [ ] #5 Every existing shared test stays green. Proof: pnpm test and pnpm run test:integration
<!-- AC:END -->
