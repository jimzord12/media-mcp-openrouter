# I.3 Events and records

> 📖 **Reference.** Look things up here; the chapters teach them.

### Two kinds, two places

See 1.8 and 3.6.

- **Work records:** what the work produced. Committed *with the work* into the product's repository, one file per Step instance. Truth about the work; survives a dead SD card.
- **Runtime events:** what the machine is doing. In HQ's SQLite on the Pi, deleted after 30 days. Truth about what is running.

> [!NOTE]
> **Names may still change.** The work-record format is the factory's **published language** (a documented format that several areas share and none of them owns): fixed in slice 2. The names of the events agents wait for are also open until then.

## Work records

### Where

`.factory/events/<step-instance>.jsonl`, in the same commit as the Step's work.

### What they carry

| Record | Carries | Example in Finish Line's run |
|---|---|---|
| `step.started` | Kept in HQ until the finish, then committed with it, so a start costs no push | Task 3's Code Writing, attempt 2 |
| `step.finished` | The Outcome, the commit, tokens and cost | Task 3's Refereeing Round 2, Outcome `green` |
| `step.failed`, `step.skipped` | The reason; written by the role that decided | — |
| A finding | The check, a severity, one line; and each check's closing count | M2's Review Round 1: three findings, two Required |
| A decision | What, where, the options, the choice, why | The Manager records the owner's answer to the callback-address Blocker |
| A review verdict | `clean` or `findings`, or `approve` / `reject <step>` | The Manager's Task Examination of M2: `approve` |

> [!NOTE]
> **Open (G2).** Who commits the records of *machine* and *owner* Steps (`setup.verified`, Brief Approval), and on which branch.

## Runtime events

| Event | Means | Example in Finish Line's run |
|---|---|---|
| `step.ready` | A Step instance's inputs exist | Refereeing Fixes for the Tester, after Round 1 ends `red-tester` |
| `step.waiting` | With its reason and expected end (`usage-limit`, `external`, `owner (paused)`…) | Task 3's Code Writing: `usage-limit`, until 15:00 |
| `step.resumed` | A wait ended | 15:00: the limit has reset |
| Container events | Started, stopped, out of memory | M2's work container recreated after the reboot |
| Start events | A start asked for, allowed or refused | Wednesday evening, paused: the Team lead's start is refused |
| Agent events | Blocked; a usage limit and the wake after it; a login expired | The Implementer's pane shows the limit screen at 13:10 |
| CI events | A run asked for, and its result | Full Verification on M2's final commit: `green` |
| HQ events | Restarted and reconciled | After the power cut |

## Events a role can wait for

Through `hq wait --for <event>`. HQ prompts the pane when the event is recorded.

| Event | Who waits | Example in Finish Line's run |
|---|---|---|
| `step.ready` | The Team lead, or the role the graph names | M2's Team lead, for Refereeing Fixes |
| `escalation` | The Manager | — |
| `setup.verified` | The first Manager, before `hq start milestone` | `skeleton`'s Manager, before its first Milestone |
| `owner-request` | The Manager of the latest released batch | "Sign-in loops back to the home page on my phone." |
| A pull request ready, a Milestone merged | The Manager | M2 merged into `batch/skeleton` |
| A Blocker answered | The role that raised it | The callback-address Blocker, answered in Needs you |
