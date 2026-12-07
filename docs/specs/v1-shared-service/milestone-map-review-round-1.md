# Milestone Map Review, Round 1: Release Batch v1-shared-service

The report of Round 1's fresh Reviewer on [the Draft Milestone Map](milestone-map.md), as read at commit 4bc1d7d on 7 December 2026, with the Manager's notes. The findings end the Round.

## The Manager's notes

The two core checks pass: every criterion P1 to P14 and L1 to L10 is in exactly one Milestone, and the order has no cycle. The five Required findings are about whether the map can be delivered as written. The Manager agrees with all five; take them as the Reviewer worded them, and the Optional findings and the Nit.

- **R1 is partly the Manager's doing:** its brief asked the Solutions Architect which Milestones could run in parallel. Delivery runs a batch's Milestones one at a time, with a Pit Stop between them, so the map says 1, 2, 3 and nothing about parallel work.
- **The owner's visit (the first Optional finding):** the Manager asks the owner at Milestone 1's Briefing; the Milestone's other Tasks go on meanwhile and only the P14 Task waits.
- **Milestone 3 at the Milestone Task Limit:** name the split in advance, as the Reviewer suggests, so that a cut of nine Tasks needs no new decision.

## The Reviewer's report

VERDICT: CHANGES NEEDED
REVIEWED: docs/specs/v1-shared-service/milestone-map.md (batch/v1-shared-service @ 4bc1d7d)   ROUND: 1
CHECKS RUN: none (Milestone Map Review). Read the map, spec.md and decomposition.md in full, the relevant parts of delivery.md, and spot-checked the code claims. The spec has not changed since the approved commit e9d7731 apart from its approval lines.

### Each success criterion and its one Milestone

| Criterion | Milestone | Proven in | Note |
|---|---|---|---|
| P1, P2 | 1 Release workflow | Delivery and Release | Release part not separated (R4) |
| P5, P10, P14 | 1 | Delivery | P10 is checked again in Milestone 2's Review (R5); P14 needs the owner's visit |
| P6 | 1 | Delivery and Release | Checked again in Milestone 2's Review (R5) |
| P7 | 1 | Delivery and Release | Release part not separated (R4) |
| P3, P4, P8, P11, P12, P13 | 2 Deploy script | Delivery | |
| P9 | 2 | Release only | No Delivery part stated (R4) |
| L1, L2, L3, L4, L5, L9 | 3 Live service | Delivery | |
| L6 | 3 | Release only | Also needs Milestone 2's smoke and restart modes (R4) |
| L7 | 3 | Release only | Milestone 3 builds only a runbook row for it (R4) |
| L8 | 3 | Release only | The memory reading is built in Milestone 2 and recorded by the Manager (R4) |
| L10 | 3 | Release only | Milestone 3's part is L9's check and the runbook row (R4) |

Every criterion is in exactly one Milestone; none is in none or in two. Section 5 of the spec, the Release, is correctly kept out of the Milestones.

**Cycles:** none. The map gives 1 → none, 2 → 1, 3 → none; with the dependency R2 asks for (3 → 1 and 2) there is still none.

### Required findings

**R1. milestone-map.md:41, :64-66. The parallel claim contradicts Delivery.**
- "Milestones 2 and 3 do not depend on each other and could swap" and "Milestone 3 can run beside Milestone 1 or 2", against delivery.md:14 ("The next Milestone's Brief starts only when the Pit Stop has ended") and :129 ("Inside one Release Batch the Milestones run one at a time"), and against the spec's build order (spec.md:59, :61). The "shares no file" claim is true for the files, but that is not the test Delivery applies.
- Fix: delete "could swap" and the second bullet of section 4. State that the Milestones run 1, 2, 3, one at a time. The file table can stay as information for Review.

**R2. milestone-map.md:39. Milestone 3's "Depends on: none" contradicts the map's own Dependency Map and the spec.**
- The runbook "Needs first: every other section" (map line 27): it names the `production` Environment's secrets, `RELEASE_ACTORS`, the dispatch inputs and `rollback`'s exact verification (spec.md:285-299), and the attestation fallback, if Milestone 1 takes it, changes the runbook (spec.md:191). With "none", the Milestone Start Check lets Milestone 3 start whenever Milestone 2 is blocked, and its runbook would be written before those names exist.
- Fix: "Depends on: Milestones 1 and 2", with the reason.

**R3. milestone-map.md:66. The smoke script's contract is not "fixed by the spec", and nothing in Delivery proves the two halves agree.**
- The spec fixes the path, what the inputs are, and `SMOKE_ALLOW_LOOPBACK_HTTP`. It does not fix how the script receives the origin, the token, `checks` and `persist_from`; its exit status; the output form the deploy summary reads; or whether the step or the script refuses `checks: full` with no token. Milestone 2's smoke step cannot be verified in Milestone 2, because the script does not exist yet, and L5 runs the script only from its own spec. The two first meet in the Release's deploy run, after the service is live; a mismatch there fails the Release.
- Fix: Milestone 2 fixes the invocation in `release.yml` (names, exit status, output lines) and Milestone 3 builds the script to it. Add to Milestone 3's proof idea: "`smoke-live.spec.ts` invokes the script with exactly the variables and arguments `release.yml`'s smoke step passes, and Milestone 3's Review compares the two". Delete "fixed by the spec".

**R4. milestone-map.md:29, :37-39. The map does not say what part of each Release criterion, or Delivery-and-Release criterion, its Milestone owns.**
- Milestone Recording copies the map into the backlog, and a Milestone's Reviewer must mark each acceptance criterion proven or not. As mapped, Milestone 2 carries P9 and Milestone 3 carries L6, L7, L8 and L10, none of which can be proven in Delivery, so neither Milestone can pass its Review as written.
- Fix: under each Milestone, one line per such criterion, "Delivery: … / Release: …". For example: P9: the read calls and the stop-before-change through P4's tests / the deploy run. L6: L5 and Milestone 2's smoke and restart modes / the four runs. L7: the runbook's Smoke Proof Walk row / the owner. L8: none in Milestone 3, the memory reading is P11's in Milestone 2 / the closing report and its `docs/RELEASES.md` row. L10: L9 and the runbook's connection-check row / Pre-launch item 3. P1, P2, P6, P7: the workflow file, `node --test` and P14 / the API reads in Pre-launch, the Release Candidate Cut activity read, the deploy run's verification, and smoke check 6 live.

**R5. milestone-map.md:38, :62. The spec's re-check of P6 and P10 in a later Milestone's Review is in no Milestone.**
- spec.md:101 and :344: every later Milestone that changes `release.yml` checks P6 and P10 again in its Review. Milestone 2 adds the deploy-script steps, the rollback job's steps and the smoke step, and parts of the two criteria can only be shown once those exist (the Northflank token only in the deploy-script steps; `packages: read` and `attestations: read` in the rollback job only; inputs only through `env:`).
- Fix: add to Milestone 2's row: "Its Review checks P6 and P10 again on the changed `release.yml` (spec 4.1)". A duty, not ownership: P6 and P10 stay in Milestone 1.

### Optional findings

1. **milestone-map.md:53-55.** The owner's visit is placed correctly, but the map does not say when the Manager asks for it or what Milestone 1 does while waiting. Fix: the Manager asks at Milestone Briefing; Tasks 1 to 5 go on meanwhile; only the P14 Task waits; if the visit has not happened when Task 5 is committed, the Milestone waits and the Manager reports it.
2. **milestone-map.md:43-49.** The size estimates leave little room. Milestone 3 is at exactly the Milestone Task Limit of 8, and the map drops the spec's contingency (spec.md:419); name the split in advance (3a: storage, TLS, the connection check, the images, `/readyz`; 3b: the smoke script and the runbook). Several expected Task titles fail Task Test 1 ("CI's concurrency and the `environment:` key check"; "the push trigger (checked build, attestation, self-verification, pruning)"; "Read calls and migration run"; "`pause` and `restart`"): Milestone 1 reaches 8 at most, Milestone 2 reaches 8 or 9; say so. The map places the `environment:` key check with CI's concurrency, but spec.md:100 puts it in DRAFT-11's Task 5.
3. **milestone-map.md:37-38.** The attestation verification command is shared by Milestones 1 and 2. Fix: Milestone 1 fixes the command and its flags, and Milestone 2's `rollback` uses it verbatim, compared in Milestone 2's Review.
4. **milestone-map.md:35-39.** The Milestones table has no risks column, though Milestone Cutting asks each Milestone to carry its sections' risks. Fix: a column, or copy each Milestone's risk rows into its backlog entry at Milestone Recording.

### Nit

- **milestone-map.md:37.** "The token-path experiment shows each row of the trust table refused" claims too much: some rows are shown by files and tests, some are not tried, one is shown in Release. Fix: "each row the spec says is tried".

### For information

- The risk "`appliedMigrationCount` on an empty database must answer 0" is already handled (shared/src/db/client.ts:48-51).
- The code claims spot-checked all hold, and no Milestone adds a dependency, so no lockfile is shared.
- Friction: the Milestone Map template in decomposition.md does not say that Milestones run one at a time, so a Solutions Architect can write a parallel-work section that Delivery never allows.
