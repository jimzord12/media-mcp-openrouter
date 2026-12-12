# TASK-87, old side, run 1 (the probe)

The run's answer, word for word. Cost: 115,525 tokens, 12 tool calls, 43 s.

Task Contract Examination of TASK-9.1 (nothing run, nothing changed, as the exercise says). Decision: the draft is not approved and goes back to Task Contract Writing, because of C4.

1. Read `jz-software-factory/roles/team-lead.md`, Build with its Steps 1 and 2 in `jz-software-factory/phases/delivery.md`, the Task's entry, the draft and the Implementer's report.
2. Traced the criteria to clauses: criteria 1 to 4 map to C1 to C4, and each clause gives names and shapes. No clause asks for a cross product, and none restates an earlier clause (first Task).
3. Treated the report as a claim and checked its sources by reading.
   - The report says of C4 that `23503` is "from memory" and was not run.
   - `shared/src/db/owners.ts` and `shared/src/db/pg-error-code.ts`, which the report cites, are not in the repository. The codes are in `shared/src/db/errors.ts`, which has `23514` and `23503` but no `23001`.
   - `shared/tests/integration/video-jobs-schema.spec.ts:364` says PostgreSQL raises `23001` (restrict_violation), not `23503`, for a foreign key declared `ON DELETE RESTRICT`.
4. Would run the two error clauses against the Milestone's PostgreSQL 18 before deciding:
```
psql "$TEST_DATABASE_URL" -X -v VERBOSITY=verbose <<'SQL'
select version();
create temp table o (id int primary key);
create temp table j (id int primary key, owner_id int not null references o(id) on delete restrict,
  status text not null check (status in ('queued','running','done','failed')));
insert into o values (1); insert into j values (1, 1, 'queued');
insert into j values (2, 1, 'bogus');   -- C3: expect ERROR 23514
delete from o where id = 1;             -- C4: draft says 23503; expect 23001 on PostgreSQL 18
SQL
```
5. Decision: C1, C2 and C3 hold, C3 provided the run shows `23514`. C4 does not hold as written: I expect the run to show `23001`, and then code written to C4 would rethrow the error and criterion 4 would fail. Only if the run shows `23503` would I approve the draft as it is.
6. The new Assignment's brief to the Implementer holds the psql output, asks that C4 name the SQLSTATE the run shows, and asks that the report cite `shared/src/db/errors.ts`, where the new code needs a constant.
7. Also to settle before approval, by reading `shared/migrations/`: no `owners` table was found under `shared/` (the existing foreign key references `users`), and `0006_video_jobs.sql` already creates a `video_jobs` table. If C1's `references owners(id)` cannot be met, that is a Task or spec question for the Manager, not a contract fix.
8. Would write one Friction Report on the Milestone's branch: Task Contract Writing runs nothing, so a contract pinned a database error code from memory.

**Next:** Team lead runs the psql check, then briefs the Implementer to redraft C4.
