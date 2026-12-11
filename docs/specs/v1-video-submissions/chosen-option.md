# Chosen Option: Release Batch v1-video-submissions

Written by the Solutions Architect on 11 December 2026, from Technical Options. It holds the [Statement of Intent](statement-of-intent.md) by reference: that file, with the Intent Confirmation yes, the product option picked (A, Generate and browse: `generate_video` and `list_video_models` both live) and the rejected options with their reasons, is part of this Chosen Option and is not repeated here. Every yes in it was **decided by the Manager on the owner's behalf (experiment)** ([decisions 4 to 9](manager-decisions.md)). The Draft Spec carries all of it forward.

## Decided before this batch

No Stack Choice is open. Every category this batch meets is settled, and none is reopened.

| Category | Decision | Where |
|---|---|---|
| Language, runtime, schema, storage, testing | Node 26, TypeScript strict, Zod 4, PostgreSQL 18 with Drizzle, Vitest | V1 spec, Decision 7 |
| Communication style | MCP over HTTPS, the `x-api-key` header | V1 spec, Decisions 2 and 7 |
| Background work | In-process, no separate worker | V1 spec, Decisions 8 and 12 |
| OpenRouter HTTP access | The project's own fetch client, not `@openrouter/sdk` | [Decision record 0001](../../decisions/0001-openrouter-http-client.md) |
| Hosting, image build and registry | Actions builds, GHCR holds a public package, Northflank runs the digest | [v1-shared-service Chosen Option](../v1-shared-service/chosen-option.md), Stack Choice A |

## Library Choices

Decided by the Solutions Architect, each with its reason. The assumptions they rest on are in [assumptions.md](assumptions.md), confirmed by the Manager on the owner's behalf (experiment), [decision 10](manager-decisions.md).

### DRAFT-15

| Choice | Decision | Reason |
|---|---|---|
| How the prune keeps the image Northflank was set up from | A build image is deleted only when it is beyond the newest five **and** more than 30 days old (assumption 12; [decision 12](manager-decisions.md)) | It needs no secret, no Northflank read and no knowledge of which commit becomes the Release Candidate, and it covers the days between the Pre-launch Checklist and the deploy. The draft's four options each fail one of those; assumption 12 gives each reason |
| The age's source | The version's `created_at` from the GitHub API listing the script already reads, against the runner's clock | Already parsed and validated by `selectForDeletion`; a version with a bad time already stops the run |

### DRAFT-16

Assumption 16, which user runs the migrations, needs an owner step (a new value on the Northflank job), so it is the Manager's on the owner's behalf, not a Library Choice. The choices below follow from it.

| Choice | Decision | Reason |
|---|---|---|
| How the service's user gets its rights | The migrator grants them at the end of every run (assumption 17) | Self-healing: a table a later migration adds is covered, and a missed grant is repaired by the next deploy. Rejected: `ALTER DEFAULT PRIVILEGES`, which covers only objects the same role creates later, does not repair anything, and is invisible in a migration file; grants written into each migration, which every future migration would have to remember |
| Where the grantee's name comes from | The user name in the job's existing `DATABASE_URL` | The job already has it, so no further owner step. The password in it is not used |
| How the check proves the migration's rights | `has_database_privilege(current_user, current_database(), 'CREATE')` and `has_schema_privilege(current_user, 'public', 'CREATE')`, and a lookup of the service's role in `pg_roles` | Read-only, so the check still changes nothing |

### DRAFT-7

| Choice | Decision | Reason |
|---|---|---|
| Per-user atomicity | The reservation locks the user's `users` row `FOR UPDATE`, the same lock the key change takes | One lock serializes a user's reservations against each other and against a key change, as TASK-6's note asks. `FOR SHARE` would let two reservations of one user pass each other |
| Total atomicity | After the user row, the reservation takes a transaction-level advisory lock (`pg_advisory_xact_lock`) on one fixed key, then counts | Serializes only reservations, for the short count-and-insert. Rejected: `SERIALIZABLE` isolation, which needs retry loops on every serialization failure; a counter row, which is a second source of truth beside the job rows. Always user row first, then the advisory lock, so no two transactions wait on each other in opposite order |
| What "active" means | One SQL predicate, used by the limits and by the key change: `reserved` or `submit_unknown`, or `submitted` unless it is a fake job submitted 5 or more seconds ago | The fixture completer then cannot disagree with the limits. The completer's own update (assumption 7) only makes stored rows say what the predicate already says |
| The fixture completer | Works on read: inside the reservation transaction and on each job read, fake `submitted` jobs 5 or more seconds old become `completed` | No timer, so nothing to stop on shutdown and nothing lost by a restart; the time is the row's |
| Job states | Text with a `CHECK` constraint (TASK-9's health-review item 3) | A new state is one migration that replaces the constraint; a PostgreSQL enum type cannot drop a value |
| The fingerprint | SHA-256, in hex, of the canonical JSON (keys sorted, absent fields left out) of the inputs the user gave | Stable across a change of the configured default (assumption 5), and cheap to compare |
| Images to OpenRouter | Base64 `data:` URLs in `frame_images` and `input_references` | A private B2 object has no public link, and a signed link would let the provider fetch user data on its own schedule. OpenRouter's guide accepts base64 data URLs in both fields ([the OpenRouter notes](openrouter-video-api-notes.md), section 7); the size limit is open ([the spec's section 7](spec.md#7-facts-not-yet-confirmed), U5) |
| Submit retries and timeout | No retry. A 60-second timeout for the submit; other calls keep 18 seconds | V1 spec, Decision 6: never resubmit when the provider may have accepted. A submit carries up to several megabytes of images, so it gets longer than the key and catalog reads. The real call in Delivery measures it |
| Where the jobs live | One new table, `video_jobs`, added by an additive migration; `mobile_fixture`'s `fixture_jobs` stays as it is | V1 spec, Decision 13: the preceding app version must keep working during the migration |
| A deleted user's jobs | `ON DELETE RESTRICT` on the user | A job may stand for a provider charge; its row must not vanish with the account, as uploads already do |
