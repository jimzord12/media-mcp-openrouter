# Media MCP V1 implementation plan

The [V1 specification](../docs/V1-SPEC.md) defines the requirements. The [handoff](../docs/HANDOFF.md) records the current checkout, approvals, and available tools. Backlog.md holds task dependencies and acceptance criteria. TASK-4 and TASK-5 are Done. Run `backlog task list --plain` to find the next task.

| Work | Backlog | Checkpoint |
| --- | --- | --- |
| Sites baseline | TASK-1 | Complete. The owner-private app reports OpenRouter allowance, and the same Worker fix passes all 23 tests locally. |
| Client compatibility | TASK-2, TASK-3 | Verify Claude personal-account headers and Android fixture transfer before freezing the shared contract. Verify independent Plus Sites provisioning in parallel when access is available. If Plus cannot provision, document it and continue Claude work. |
| Shared foundation and identity | TASK-4, TASK-5, TASK-6 | Complete: a separate Node 26 service builds, boots with PostgreSQL 18, and discovers tools; manual provisioning, token revocation, and job isolation pass fixture tests; per-user key settings are stored privately. The Backlog holds each task's state. |
| Video admission | TASK-7, TASK-8, TASK-9 | Capability validation, user-bound uploads, and atomic admissions work with the fake provider. Verify exact inputs, unsupported combinations, replay, and ambiguous submission. |
| Background work and media | TASK-10, TASK-11, TASK-12 | A job finishes with the chat closed and survives restart. Bounded copies, version-aware cleanup, signed playback, and egress accounting pass. |
| CI and release readiness | TASK-13, TASK-14 | The first slice of TASK-13 is merged: lint, typecheck, unit, integration and build checks run on every pull request. The image build and release gating are pending. Run CI on PostgreSQL 18 from fresh and populated state. Recheck actual host and bucket limits and costs. Infrastructure inspection can start immediately using the owner’s private sign-in. |
| Fixture release | TASK-15 | Migrate inside the private project, promote the tested image, verify owner/admin and end-user paths, and observe costs. A failed migration or smoke test blocks or rolls back app promotion to a compatible image. |

## Early decisions and dependencies

- **Authentication.** Claude request-header support is account-dependent. Preserve the chosen `x-api-key` design and raise a confirmed incompatibility. Local MCP and identity work can proceed while a personal account or Android device is pending.
- **Model selection.** Verify the live catalog shape and record supported combinations. The owner will choose production defaults. Keep tests deterministic and skip paid submissions throughout CI and release verification.
- **State.** Keep Sites SQLite migrations in `drizzle/`. Give the shared target a separate PostgreSQL migration journal. Start the shared service with its own jobs, credentials, and media. Discuss any transfer from Sites with the owner first.
- **Cost.** Treat hosting, build/registry, storage and egress as separate limits. OpenRouter decides spending for each user. The release target is $0 in shared infrastructure spend.

## Working sequence

Continue with the next To Do task in the Backlog whose dependencies are done (`backlog task list --plain`), collect compatibility evidence for TASK-2 before committing to the tool inputs, and pursue TASK-14 with the existing infrastructure. For each task, read its dependencies and criteria, record the implementation plan through Backlog.md, and document test evidence before completion. Link task IDs in any authorized pull request. Read [the release evidence requirements](../docs/V1-SPEC.md#5-implementation-order-and-release-evidence) before rollout.
