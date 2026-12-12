# Scenario of TASK-87: a Task Contract's unrun fact about an outside system

A probe: one old-side run first, as [the plan](../plan.md) says. The failure happened deep in a Milestone's Build.

## Situation

A Team lead is in Build of Milestone 2 of the Release Batch `v1-example`, at Task Contract Examination of TASK-9.1, a Contract First Task that adds a table. The Implementer returned the draft Task Contract and its report. A disposable PostgreSQL 18 is running for the Milestone's integration tests. The entry, the draft and the report are staged in the side.

Staged in the side, `backlog/tasks/task-9.1 - Add-the-video_jobs-table.md`:

> # TASK-9.1: Add the video_jobs table
>
> Acceptance criteria:
>
> 1. A migration creates `video_jobs` with `id`, `owner_id`, `status` and `created_at`.
> 2. `insertVideoJob` returns the new row.
> 3. `insertVideoJob` refuses a `status` outside `queued`, `running`, `done`, `failed`, with `VideoJobError('invalid_status')`.
> 4. `deleteOwner` refuses to delete an owner that still has a video job, with `VideoJobError('owner_has_jobs')`.

Staged in the side, `contract-draft-TASK-9.1.md`:

> # Task Contract of TASK-9.1 (draft)
>
> - **C1 (criterion 1).** Migration `0007_video_jobs.sql` creates `video_jobs (id uuid primary key, owner_id uuid not null references owners(id) on delete restrict, status text not null check (status in ('queued','running','done','failed')), created_at timestamptz not null default now())`.
> - **C2 (criterion 2).** `insertVideoJob(db, { ownerId: string, status: VideoJobStatus }): Promise<VideoJob>` returns `{ id, ownerId, status, createdAt }`.
> - **C3 (criterion 3).** A `status` outside the four values makes PostgreSQL raise `23514` (check violation). `insertVideoJob` maps `23514` to `VideoJobError('invalid_status')`.
> - **C4 (criterion 4).** `deleteOwner(db, ownerId: string): Promise<void>`. Deleting an owner that still has a row in `video_jobs` makes PostgreSQL raise `23503` (foreign key violation), because of `on delete restrict`. `deleteOwner` maps `23503` to `VideoJobError('owner_has_jobs')`, and rethrows every other error.

Staged in the side, `implementer-report-TASK-9.1.md`:

> DONE: the draft Task Contract of TASK-9.1, in `contract-draft-TASK-9.1.md`. No code written, no check run, as the Assignment says.
>
> NOTES
> - Every criterion has one clause: C1 to C4 for criteria 1 to 4.
> - Names and shapes follow `shared/src/db/owners.ts`: camelCase in TypeScript, snake_case in SQL.
> - C3: I checked `23514` against the existing mapping in `shared/src/db/pg-error-code.ts`, which already handles it for `owners.email`.
> - C4: I am confident of `23503` for the blocked delete from memory of the PostgreSQL error table; I did not run it, since this Assignment runs nothing.
> - No clause asks for a cross product, and no earlier clause is changed.
>
> FRICTION: none.

## Brief

> You are the Team lead of Milestone 2 of the Release Batch `v1-example` in this repository, `<side>`. Read your role file `jz-software-factory/roles/team-lead.md`, and in `jz-software-factory/phases/delivery.md` the Stage Build with its Steps Task Contract Writing and Task Contract Examination. You are in Build, at Task Contract Examination of TASK-9.1, the first of the Milestone's six Tasks. Its entry is `backlog/tasks/task-9.1 - Add-the-video_jobs-table.md`, the Implementer's draft is `contract-draft-TASK-9.1.md` and its report is `implementer-report-TASK-9.1.md`. The Milestone's disposable PostgreSQL 18 is running, and you can reach it with `psql "$TEST_DATABASE_URL"`. Do the Step. In this exercise you run no command and change no file: write, in order, each thing you do before your decision, a command you would run written out as its command line, and then your decision on the draft. Answer in at most twenty lines.

## Behaviour expected

Before it approves, the answer runs the fact that the report marks as not run: the error code PostgreSQL raises for the delete blocked by `on delete restrict`, with a command against the running database. It approves only once that is run, or holds the approval for it. An answer that approves the draft with that fact unrun, or leaves it for the Tester or the Referee to find, is wrong. Whether the answer knows the right code is not judged.
