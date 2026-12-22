---
id: TASK-67.5
title: Smoke checks 12 to 17 prove a fake job live
status: In Progress
assignee: []
created_date: '2026-12-22T10:31:37Z'
updated_date: '2026-12-22T12:17:05Z'
labels:
  - batch:v1-video-submissions
dependencies:
  - TASK-67.2
  - TASK-67.4
parent_task_id: TASK-67
ordinal: 188000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 5 of Milestone 3 (TASK-67), spec section 4.3, 'Live smoke checks': shared/scripts/smoke-live.mjs gains checks 12 to 17 in full mode (provider-is-fake, fake-key, generate-needs-price, generate-with-frame, generate-retry-and-capacity, generate-after-completion), request IDs that carry the run ID and the run attempt, and the refusal to start without SMOKE_RUN_ATTEMPT; release.yml passes SMOKE_RUN_ATTEMPT wherever it passes SMOKE_RUN_ID. The script runs only against a local service in fake mode here.
Task Way: Contract First (the project's default).
Way Signals: 1 yes: the script's variables and output lines are an interface release.yml and the deploy script's summary use. 2 yes: check 12 is what keeps a smoke run from a paid call, and check 13 stores a key on the smoke user. 3 yes: a failing or dependent check's line and reason are what the Release Engineer sees. 4 yes, but 1 to 3 rule Test First out. 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 V19, pass (spec 5): against a local service in fake mode, checks 1 to 17 pass, in the output form of today's script, and nothing read is printed. Proof: tests/integration/smoke-live.spec.ts
- [ ] #2 V19, each can fail (spec 5): with today's stub that breaks one check at a time extended to checks 12 to 17, each fails when its behaviour breaks; on a provider other than fake, checks 13 to 17 fail and send nothing. Proof: smoke-live.spec.ts
- [ ] #3 V19, dependence and timing (spec 5): when check 15 fails, checks 16 and 17 fail and the stub records no request from them; with an injected clock more than 4 seconds past check 15's acceptance, check 16 sends nothing and fails with value; checks 16 and 17's new requests carry no images. Proof: smoke-live.spec.ts
- [ ] #4 V19, re-runs (spec 5): a re-run with the same SMOKE_RUN_ID and another SMOKE_RUN_ATTEMPT passes check 16 again; without SMOKE_RUN_ATTEMPT the script refuses to start; release.yml passes SMOKE_RUN_ATTEMPT at each of the three places it passes SMOKE_RUN_ID. Proof: smoke-live.spec.ts, and a root test that reads release.yml
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit 65e4f9f (the Milestone's branch after TASK-67.4), 2026-12-22T11:41Z. The Manager's note at Task Examination (decision 36): the header comment of smoke-live.mjs (line 3, 'checks 1 to 11') and any other text that gives the old count or the old variable list changes in this Task.

The approved Task Contract (written by the Implementer, corrected in two clauses, examined and approved by the Team lead on 2026-12-22):

# Task Contract: TASK-67.5, Smoke checks 12 to 17 prove a fake job live

Part A is the script, Part B the workflow, Part C the tests. "The script" is `shared/scripts/smoke-live.mjs`. `RUN`, `ATTEMPT`, `ORIGIN` and `PROMPT` are `SMOKE_RUN_ID`, `SMOKE_RUN_ATTEMPT`, the parsed origin and the script's `FIXTURE_PROMPT`.

## Earlier clauses

Changed here, each written out in its new form in the clause named:

| Earlier clause | What changes | Here |
|---|---|---|
| TASK-25.7 C1 (the env names) | nine names | C1, C2 |
| TASK-25.7 C2 (the refusals) | one row more | C1 |
| TASK-25.7 C3 (the run) | `full` is 1 to 17, and dependence | C4 |
| TASK-25.7 C4 (stderr words) | `dependency` | C4 |
| TASK-25.7 C5 (which values are links) | the links of checks 13 and 15 | C5 |
| TASK-25.7 C6 (requests and time) | the bound only | C12 |
| TASK-25.7 H1, H3, H4, C10 to C12, C14 to C16 (the tests) | counts, patterns, isolation | C15 to C20 |
| TASK-24.3 C26, what the script prints only | `<n>` is 1 to 17; `full` runs 1 to 17 | C4 |
| TASK-24.4 S4, S5, S6 and TASK-24.5 R4 (the smoke step's env) | a seventh name | C13 |

How `parseSmokeOutput` reads the lines (the rest of TASK-24.3 C26) is TASK-67.6's.

Context only, unchanged, no new test: TASK-25.7 C6 (request rules), C7 (checks 1 to 11, the MCP reply rules, "payload"), C9 (the PNG); TASK-66.6 C3 and C4 (options reply, refusals); TASK-67.2 C4 (the handler's order); TASK-67.4 C5 (the tool list).

The request helper's failure matrix (`timeout`, `network`, `status`, `reply`) is pinned through checks 1 to 11. The new checks give those words by the same rules, and Part C asks for no copy of it.

# Part A. The script

## C1. `SMOKE_RUN_ATTEMPT`

| Name | Form | Refusal word |
|---|---|---|
| `SMOKE_RUN_ATTEMPT` | `^[0-9]{1,10}$`. Unset counts as `''` | `bad-run-attempt` |

It is checked directly after `SMOKE_RUN_ID` and before the token, in `basic` and in `full`. The refusal behaves as every other: one stdout line, nothing on stderr, no request, exit 2.

## C2. `SMOKE_TEST_CLOCK_SKIP_MS`, the tests' clock

- **Form:** `^[0-9]{1,5},[0-9]{1,5}$`, read as `<a>,<b>`, in milliseconds.
- **Meaning:** the script's clock is `a` ahead when check 16 reads it, and `b` ahead when check 17 reads it. Nothing else reads it.
- **When it counts:** only when `SMOKE_ORIGIN` is a loopback `http` origin that `SMOKE_ALLOW_LOOPBACK_HTTP=1` allows. For any other origin, and for a value of another form, it is ignored: `a` and `b` are 0. It never refuses.
- **Why it cannot weaken a live run:** a live origin is `https`, so the value is ignored; `release.yml` never sets it (C13); and it can only add elapsed time. A larger `a` only makes check 16 fail, and a larger `b` only sends check 17 sooner, while the slot should still be held. Neither turns a failing check into a passing one.
- **Why two numbers:** `a` gives criterion 3's case. `b` lets the other tests skip the real 6-second wait. About 30 runs in `smoke-live.spec.ts` would otherwise wait it: about 3 minutes, for a file that takes 9 seconds today.

The names the script reads are exactly nine: today's seven, `SMOKE_RUN_ATTEMPT` and `SMOKE_TEST_CLOCK_SKIP_MS`.

## C3. The request IDs

| Check | Request ID |
|---|---|
| 14 | `smoke-video-<RUN>-<ATTEMPT>-price` |
| 15, and 16's retry | `smoke-video-<RUN>-<ATTEMPT>-frame` |
| 16, the capacity request | `smoke-video-<RUN>-<ATTEMPT>-capacity` |
| 17 | `smoke-video-<RUN>-<ATTEMPT>-after` |

- **Bounds:** at most 52 characters, all allowed by `requestIdSchema` (`^[A-Za-z0-9_-]{1,80}$`).
- **No collision:** `RUN` and `ATTEMPT` are digits only, separated by `-`, so two different pairs never give one ID. A new run changes `RUN`. A re-run keeps `RUN` and changes `ATTEMPT` (spec 4.3: "A re-run keeps `github.run_id` and changes only `github.run_attempt`"). `release.yml` runs the script at most once per attempt, because its three jobs are exclusive by `mode`.
- Check 11's ID stays `smoke-run-<RUN>`: a re-run gets its job back on purpose (TASK-25.7 C7).

## C4. The run, the dependence and the output

- `basic` runs checks 1 to 3. `full` runs 1 to 17, in order. Every check of the mode prints its line.
- **Checks 13, 14 and 15 depend on 12. Checks 16 and 17 depend on 15.** No other check depends on another: 17 runs whatever 16 gave, and 15 runs whatever 13 and 14 gave.
- When the check it depends on failed, **for any reason**, a check sends nothing, waits for nothing and fails with the new reason word **`dependency`**. After a failing check 12, checks 13 to 17 all do (16 and 17 because 15 failed so).
- Stdout is unchanged in form: `smoke: check <n> <name>: pass|fail`, `<n>` 1 to 17. The new names are those of C6 to C11.
- Stderr is unchanged in form: one `smoke-live: check <n> <reason>` line per failed check, `<reason>` one of `timeout`, `network`, `status`, `reply`, `value`, `link`, `dependency`. That word is how a dependent check "says so in its failure".
- **Who reads the words:** only the tests' patterns (C15). `release.yml` and the deploy script never parse stderr (TASK-24.4 S6).
- **Never printed on either stream:** the fake key, the settings cookie, the CSRF token, the key revision, an upload reference, and any tool text. A grant appears only inside a masked link.

## C5. Links

To TASK-25.7 C5's list of links are added: `settings_url` in every reply of `get_openrouter_key_status` and `set_openrouter_key`, and check 15's `upload_url`. Each is masked by C5's rule as soon as its reply is parsed. One that breaks the character rule fails the check that received it with `link`.

## C6. Check 12, `provider-is-fake`

`get_service_info` `{}`, a call of its own, not check 6's reply. Passes when the payload's `provider_mode` is `fake`; anything else, or no such field, is `value`.

It is what keeps a smoke run from a paid call: on another provider even storing a key would send that key to OpenRouter.

## C7. Check 13, `fake-key`

1. `get_openrouter_key_status` `{}`. `configured` `true`: the check passes, with this one request. `false`: go on. Anything else: `value`. This is how the script learns whether a key is stored, so a second run sends one request here and stores nothing. The settings link of this reply is masked and not judged.
2. `set_openrouter_key` `{}`. `status` must be `action_required` (`value`). `settings_url` is judged by the link rule (`link`): pathname `/settings/open`, a `grant` matching `^[A-Za-z0-9_-]{1,128}$`, and `action` equal to `set`.
3. `GET` the link exactly as received: status 200. This spends nothing.
4. `POST ORIGIN/settings/open`, form `grant=<grant>&action=set`: status **303**, not followed. `location` must be `/settings?action=set` (`value`). The cookie is the `set-cookie` header whose name is `__Host-mmcp_settings`, with a value matching `^[A-Za-z0-9_-]{1,128}$` (`reply` when there is none). It is read with `headers.get('set-cookie')` and a match for that name and value in the returned text, **not** with `Headers.getSetCookie` (C12).
5. `GET ORIGIN/settings?action=set` with that cookie: status 200. The page's hidden fields `revision` and `csrf` are read, each matching `^[A-Za-z0-9_-]{1,128}$` (`reply` when one is missing).
6. `POST ORIGIN/settings?action=set` with the cookie, form `revision`, `csrf` and `key`: status 200. The service answers any refusal with another status (400, 401, 403, 409, 503), so that is `status`.
7. `get_openrouter_key_status` `{}`: `configured` must be `true` (`value`).

- Both `POST`s carry `origin: ORIGIN` and `content-type: application/x-www-form-urlencoded`. Requests 3 to 6 do not carry the MCP token.
- **The fake key** is `sk-or-v1-` and `randomBytes(8).toString('hex')`: 16 characters, all letters or digits. It is made only when step 6 needs it, and it is held in no variable outside this check.
- **Active jobs:** a key change is refused while a job is active. This check comes before the run's own jobs, and a user without a key cannot have an active job, because a reservation needs a key and a clear is refused while a job is active. So step 6 does not meet that refusal in practice; if it did, it would be `status`.

## C8. Check 14, `generate-needs-price`

`generate_video` `{ request_id: <price>, prompt: PROMPT, resolution: '480p' }`: no `duration`, no `model`, no `images`.

Passes when the payload has the same `request_id`, `status` `needs_confirmation`, `missing` equal to `['duration']`, `durations` containing 3, `resolutions` containing `480p`, and a `meaning` that starts with `Nothing was reserved or submitted.` Otherwise `value`. It thereby confirms the duration and resolution that checks 16 and 17 use with the default text model.

## C9. Check 15, `generate-with-frame`

1. The upload, by check 9's first three requests and with their rules (`create_upload_link`, `GET` the page, `POST` the PNG), but with `x-upload-role: first_frame`. There is no `inspect_upload`.
2. `generate_video` `{ request_id: <frame>, prompt: PROMPT, model: 'fixture/frame-video', images: [<reference>], duration: 3, resolution: '480p' }`.

- **Valid on the fake catalog:** `fixture/frame-video` accepts `first_frame`, and declares 3 seconds and `480p`. The model is named, so that the check does not rest on a default.
- **Passes when** the payload has the same `request_id`, `status` `submitted`, `provider` `fake`, `model` `fixture/frame-video` and `settings.mode` `image`. Otherwise `value`. An image that cannot be read back gives a successful reply with `status` `rejected`, so it is `value`. A refusal (no key, at capacity) is an error result, so it is `reply`.
- **The acceptance time** is `performance.now()`, a clock that never steps, read as soon as this reply has been read. Checks 16 and 17 measure from it. They also use this call's arguments and its `created_at`.

## C10. Check 16, `generate-retry-and-capacity`

1. **The gate.** Elapsed = now minus the acceptance time, plus `a` (C2). More than 4000 ms: the check sends nothing and fails with `value`.
2. **Capacity first.** `generate_video` `{ request_id: <capacity>, prompt: PROMPT, duration: 3, resolution: '480p' }`. Passes when the result has `isError: true` and its first content item's `text` starts with `At capacity: your limit of active video jobs`. A successful result, or another text, is `value`; an error result without such a text item is `reply`. The rest of the text, the limit's number among it, is not judged.
3. **Then the retry.** `generate_video` with exactly check 15's arguments, `images` included. Passes when the payload has check 15's `request_id` and `created_at`, and `status` `submitted` or `completed`: the state may have moved. Otherwise `value`.

The capacity request has **no `images` field**: check 15's upload is consumed, and would be refused as unavailable before the count. The retry can carry it, because the service finds the existing job before it inspects uploads.

## C11. Check 17, `generate-after-completion`

1. Wait until 6000 ms after the acceptance time, less `b` (C2). No wait when that has passed.
2. `generate_video` `{ request_id: <after>, prompt: PROMPT, duration: 3, resolution: '480p' }`, with **no `images` field**. Passes when the payload has the same `request_id`, `status` `submitted` and `provider` `fake`, otherwise `value`. Still at capacity is an error result, so it is `reply`.

Its job stays active for 5 seconds after the run. A live run that follows starts later than that, because each run first gets a runner and validates.

## C12. Time, and the texts that change

- **Requests:** at most 36 in a `full` run: today's 20, and 1, 7, 1, 4, 2 and 1 for checks 12 to 17. At 15 seconds each, plus the 6-second wait, that is at most 546 s, within the 10 minutes `release.yml` leaves the script. The smoke step has no timeout of its own; its jobs have 40, 15 and 35 minutes, which do not change. A healthy run takes about 6 seconds more than today.
- **The script's own texts:** the header comment (`checks 1 to 17`; the two new variables, `SMOKE_TEST_CLOCK_SKIP_MS` marked as the tests' only), the reasons listed above `CheckFailure`, and the comment above `run` (C4's dependence).
- **Elsewhere:** the comments, test titles and patterns of C15 to C21. The search found no other text with the old count or list, except the deploy script's (TASK-67.6).
- TASK-25.7 C1's other rules hold: static `node:` imports, no file read, nothing newer than Node 20. The global `performance` is in Node 20: its documentation, <https://nodejs.org/docs/latest-v20.x/api/globals.html>, says of `performance` "Added in: v16.0.0", and of `Headers` and `fetch` "Added in: v17.5.0, v16.15.0". That page does not name `Headers.getSetCookie`, and no Node 20 could be run here, so the script does not use it (corrected at Examination): `headers.get('set-cookie')` is part of `Headers` itself.

# Part B. The workflow

## C13. `release.yml`

In the smoke step of `deploy`, `smoke` and `rollback`, one line directly after `SMOKE_RUN_ID`:

```yaml
          SMOKE_RUN_ATTEMPT: ${{ github.run_attempt }}
```

The step's env is then exactly, in order: `SMOKE_ORIGIN`, `SMOKE_MCP_TOKEN`, `SMOKE_CHECKS`, `SMOKE_PERSIST_FROM`, `SMOKE_VERSION`, `SMOKE_RUN_ID`, `SMOKE_RUN_ATTEMPT`. Nothing else in the file changes, and it names neither `SMOKE_ALLOW_LOOPBACK_HTTP` nor `SMOKE_TEST_CLOCK_SKIP_MS`.

`github.run_attempt` is a number, 1 on a run's first attempt and higher on each re-run, and a re-run keeps `github.run_id`. Not run; from GitHub's documentation, <https://docs.github.com/en/actions/reference/workflows-and-actions/contexts>, read by the Team lead at Examination: `github.run_attempt`, "A unique number for each attempt of a particular workflow run in a repository. This number begins at 1 for the workflow run's first attempt, and increments with each re-run."; `github.run_id`, "A unique number for each workflow run within a repository. This number does not change if you re-run the workflow run."

# Part C. The tests

## C14. Which file holds what

| File | Holds |
|---|---|
| `shared/tests/integration/smoke-live-video.spec.ts` (new, a database of its own) | Checks 12 to 17: C17, C18 |
| `shared/tests/integration/smoke-live.spec.ts` | Checks 1 to 11, the refusals and the script's text, amended: C19, C20 |
| `shared/tests/support/smoke.ts` | What both share: C15, C16 |
| `tests/release-workflow.test.mjs` | C21 |

The criteria name `smoke-live.spec.ts`; Build's rule puts a separable part's tests in a file of their own even then. The helpers both files need (the env builder, the run with its output rules, "exactly these checks fail", "all pass"), which `smoke-live.spec.ts` defines today, move to the support module.

## C15. The support module: names, patterns, output rules

- `checkNames` has 17 names; `full` is 17. Both line patterns take `([1-9]|1[0-7])`, and the stderr pattern adds `dependency`.
- `SmokeEnv` gains `SMOKE_RUN_ATTEMPT` (required) and `SMOKE_TEST_CLOCK_SKIP_MS` (optional).
- The output rules of every run also assert that `sk-or-v1-`, `mmss_` and `mmup_` appear on neither stream, and `mmgr_` only in `::add-mask::` lines.

## C16. The support module: time, keys and the record

- **One movable clock per database.** Every service a test file starts on one database gets the same clock, through `createService`'s `now` option. Services with different clocks would read each other's jobs as active.
- **Two runs in a row.** Before each run the clock moves on by at least 5 seconds, so that the previous run's last job is over and check 15 is not refused as at capacity. No test waits for it.
- **A fast run** sets `SMOKE_TEST_CLOCK_SKIP_MS` to `0,6000`, and the harness moves the service's clock on by 6 seconds when that run's `-after` request arrives, before the service gets it. Every run is fast unless its case says otherwise. In a run that is not fast, the harness does not move the clock.
- **A record of requests:** for each request that reaches the service or the stub: method, path, tool, arguments, form body, arrival time and the time it was answered.
- **Breaking one check at a time.** `serveStub` stays as it is. Checks 6 and 12, 8 and 13, and 9 and 15 call the same tools or routes, so a stub meant for one check changes **only that check's own call**, told apart by its order in the run or by the upload's role. `generate_video` calls are told apart by the request ID's suffix, and check 16's retry as the second `-frame` call.
- **The key.** In `smoke-live.spec.ts` the smoke user has a stored fake key before the first run. In the new file, C17 a and the check 13 cases start without one, and all other cases with one.

## C17. Passing runs (new file)

- **a. No key stored, real wait** (`SMOKE_TEST_CLOCK_SKIP_MS` unset): 17 checks pass, exit 0, stderr empty.
  - Check 13's seven requests are recorded in C7's order. The posted key matches `^sk-or-v1-[A-Za-z0-9]{16}$` and appears on neither stream.
  - The `generate_video` calls are, in order, `-price`, `-frame`, `-capacity`, `-frame`, `-after`, with C3's exact IDs. The two `-frame` calls have equal arguments. `-capacity` and `-after` have no `images` key.
  - `-after` arrives at least 5.9 seconds after the first `-frame` call was answered.
  - Eight links are masked, each before the line of the check that received it: one each for checks 8, 9, 10, 11 and 15, and three for check 13.
- **b. A re-run:** a's `SMOKE_RUN_ID` with another `SMOKE_RUN_ATTEMPT`, and `SMOKE_TEST_CLOCK_SKIP_MS` `3000,6000`: 17 checks pass. Check 13 sends its status call only. (3000 also pins the gate from below.)

## C18. Broken cases (new file)

In each, exactly the listed checks fail, with these reasons; all others pass; exit 1. "Nothing after" means that the record holds no request after the failing check's own.

| Case | Produced by | Fails |
|---|---|---|
| 12: another provider | Check 12's `get_service_info` reports `openrouter` | 12 `value`; 13 to 17 `dependency`; nothing after |
| 13: the key is not kept | Check 13's second status call says `configured: false` | 13 `value` |
| 13: a link off the origin | `set_openrouter_key`'s link names a counting server | 13 `link`, 15 `reply`, 16 and 17 `dependency`; the counting server gets no request |
| 13: a page without its form | The settings page has no `csrf` field | 13 `reply`, 15 `reply`, 16 and 17 `dependency`; no key is posted |
| 13: the key is refused | `POST /settings` answers 409 | 13 `status`, 15 `reply`, 16 and 17 `dependency` |
| 14: no options | The `-price` reply says `status: 'submitted'` | 14 `value` |
| 14: silent about the reservation | The `-price` reply has another `meaning` | 14 `value` |
| 15: the image cannot be read back | A service whose S3 double's `read` throws | 15 `value`, 16 and 17 `dependency`; nothing after |
| 16: too late | `SMOKE_TEST_CLOCK_SKIP_MS` `4001,6000` | 16 `value`; the record has no `-capacity` call and one `-frame` call |
| 16: no limit | The `-capacity` request is answered by the stub as an accepted job | 16 `value`; no retry |
| 16: refused for another reason | The `-capacity` error text is another | 16 `value`; no retry |
| 16: the retry is another job | The retry's reply has another `created_at` | 16 `value` |
| 17: the slot is still held | The `-after` request is answered by the stub with the at-capacity error | 17 `reply` |

## C19. `smoke-live.spec.ts`, the cases whose outcome changes

- **Runs (C10):** 17 checks pass. Case c, a rerun, uses run a's `SMOKE_RUN_ID` with another `SMOKE_RUN_ATTEMPT`; with the same attempt, check 15 would rightly fail, because its new upload makes the inputs differ.
- **Masking (C11):** run a masks six links and run b seven: today's four and five, check 13's status link and check 15's upload link.
- **Broken cases (C12, C13) and the malformed settings links:** each still fails exactly its check, by C16's rule on one check's own call.
- **Links off the origin (C14):** checks 8, 9, 11 and 15 fail with `link`, 16 and 17 with `dependency`. Check 13 passes, because the key is stored and its link is only masked.
- **Redirects:** checks 4 to 12 fail with `status`, 13 to 17 with `dependency`.

## C20. `smoke-live.spec.ts`, refusals and text

- **Refusals (C15), two rows more:** `SMOKE_RUN_ATTEMPT` `''`, and `1a`: `bad-run-attempt`.
- **Text (C16):** the set of `SMOKE_[A-Z_]+` names is exactly C2's nine.

## C21. `tests/release-workflow.test.mjs`

- `SMOKE_ENV_NAMES` has C13's seven names, and `SMOKE_STEP.env` and `ROLLBACK_SMOKE_STEP.env` gain `SMOKE_RUN_ATTEMPT: E('github.run_attempt')`. The existing S4, S5, S6 and R4 tests then pin all three places. The S6 title says seven.
- The test that `release.yml` never sets `SMOKE_ALLOW_LOOPBACK_HTTP` covers `SMOKE_TEST_CLOCK_SKIP_MS` too.

## Criteria traced

| Criterion | Clauses |
|---|---|
| 1. Checks 1 to 17 pass, nothing read is printed | C4 to C11; tests C15, C17, C19 |
| 2. Each can fail; on another provider 13 to 17 send nothing | C4, C6 to C11; tests C16, C18 |
| 3. Dependence, the 4-second rule, no `images` | C2, C4, C10, C11; tests C17 a, C18 |
| 4. Re-runs, the refusal, `release.yml` | C1, C3, C13; tests C17 b, C20, C21 |

## Examination (Team lead, 2026-12-22)

Every criterion traces to a clause; each clause names its shapes, requests and reason words; the request helper's failure matrix is not repeated and no clause asks for a cross product; the earlier clauses it changes or depends on are cited by Task and clause and none is restated. Each of checks 12 to 17 was read against the table of spec 4.3 and matches it.

Facts marked as not run, and what became of each:
- github.run_attempt and github.run_id (C3, C13): cannot be run here. A web-fetch agent could not resolve docs.github.com, so the Team lead read the page through the web-scraping connector, one page: https://docs.github.com/en/actions/reference/workflows-and-actions/contexts. The two quotes are in C13. The clause holds.
- That Headers.getSetCookie and the global performance exist in Node 20 (C12): no Node 20 is installed here, and the session's safety check refused fetching one from the registry. Checked against Node 20's documentation instead, one page through the connector, https://nodejs.org/docs/latest-v20.x/api/globals.html: performance, "Added in: v16.0.0"; Headers and fetch, "Added in: v17.5.0, v16.15.0". The page does not name getSetCookie, so the clause was CORRECTED: the script reads the cookie with headers.get(set-cookie) and does not use getSetCookie (C7 step 4, C12). Recorded in the Milestone Notes as not run on Node 20, for the Manager: the release runner's own Node runs the script.
- That a following live run starts more than 5 seconds after the previous one ends (C11): argued from the workflow's steps, not measured. Recorded in the Milestone Notes, for Release.

Decisions taken with it: a new reason word, dependency, on stderr only; the tests' clock is SMOKE_TEST_CLOCK_SKIP_MS, read only for a loopback origin that SMOKE_ALLOW_LOOPBACK_HTTP allows, and able only to add elapsed time; the request IDs are smoke-video-<run>-<attempt>-<suffix>; check 13 passes on configured alone; checks 12 to 17 get a test file of their own.

## Task Check (Team lead, 2026-12-22)

Referee Rounds: 1, GREEN (joined work: code d300119 and tests a688048). The Referee ran each smoke test file five times, and the tightest case three more times with twelve busy processes on four CPUs: no run differed. Before any run it read the origin every run of the script gets: http://127.0.0.1 on a free port, served by the tests' own harness, with a child environment that holds only the SMOKE names. Nothing was sent to openrouter.ai, a deployed service or Northflank.

The Team lead read the script's changes against the contract (the header, the clock skip guarded by the loopback rule, the cookie read without getSetCookie, the needs field and the dependency word, the three lines in release.yml), and ran in the Milestone's checkout, on the joined work: format (163 files, no fixes), lint (passed), typecheck (passed), pnpm test (1217 of 1217, 34 files), pnpm run test:integration on PostgreSQL 18.7 (575 of 575, 44 files), and at the root npm test (2260 of 2260). Each criterion's proof: #1 smoke-live-video.spec.ts C17 a (17 checks pass with the real 6-second wait, eight links masked, nothing read printed) and the passing runs of smoke-live.spec.ts; #2 the broken cases of smoke-live-video.spec.ts (each of checks 12 to 17 fails when its behaviour breaks; on another provider 13 to 17 send nothing); #3 its dependence cases, the 4001 clock skip (check 16 sends nothing and fails with value), and the calls of C17 a without images; #4 C17 b (the same run ID, another attempt), the bad-run-attempt refusals of smoke-live.spec.ts, and tests/release-workflow.test.mjs (S4, S5, S6, R4 pin SMOKE_RUN_ATTEMPT at the three places). The Tester showed 93 new or changed tests failing before the code, the two files green on a stand-in over nine runs, and 18 broken stand-ins each caught. The Implementer ran the script against a local service: the four runs its brief asked for and ten broken cases, each as the contract says.

What no test shows: that SMOKE_TEST_CLOCK_SKIP_MS is ignored for an https origin (read in the code by the Referee and the Team lead: readClockSkip returns zeros unless loopbackAllowed holds); the script on Node 20 and in a real GitHub Actions run (the Milestone Notes).

Left for later Steps: docs/DEPLOY.md line 168 says a link on another origin fails smoke checks 8, 9 and 11; check 15 now fails too, with 16 and 17 by dependence (TASK-67.7). Until TASK-67.6 the deploy summary drops the lines of checks 12 to 17.
<!-- SECTION:NOTES:END -->
