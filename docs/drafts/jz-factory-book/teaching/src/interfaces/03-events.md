# I.3 Events and records

> 📖 **Reference.** Look things up here; the chapters teach them.

**Two kinds, two places** (1.8, 3.6):

- **Work records:** what the work produced. Committed *with the work* into the product's repository, one file per Step instance. Truth about the work; survives a dead SD card.
- **Runtime events:** what the machine is doing. In HQ's SQLite on the Pi, deleted after 30 days. Truth about what is running.

> [!NOTE]
> **Names may still change.** The work-record format is the factory's **published language** (a documented format that several areas share and none of them owns): fixed in slice 2. The names of the events agents wait for are also open until then.

## Work records

**Where:** `.factory/events/<step-instance>.jsonl`, in the same commit as the Step's work.

| Record | Carries |
|---|---|
| `step.started` | Kept in HQ until the finish, then committed with it, so a start costs no push |
| `step.finished` | The Outcome, the commit, tokens and cost |
| `step.failed`, `step.skipped` | The reason; written by the role that decided |
| A finding | The check, a severity, one line; and each check's closing count |
| A decision | What, where, the options, the choice, why |
| A review verdict | `clean` or `findings`, or `approve` / `reject <step>` |

> [!NOTE]
> **Open (G2).** Who commits the records of *machine* and *owner* Steps (`setup.verified`, Brief Approval), and on which branch.

## Runtime events

| Event | Means |
|---|---|
| `step.ready` | A Step instance's inputs exist |
| `step.waiting` | With its reason and expected end (`usage-limit`, `external`, `owner (paused)`…) |
| `step.resumed` | A wait ended |
| Container events | Started, stopped, out of memory |
| Start events | A start asked for, allowed or refused |
| Agent events | Blocked; a usage limit and the wake after it; a login expired |
| CI events | A run asked for, and its result |
| HQ events | Restarted and reconciled |

## Events a role can wait for

Through `hq wait --for <event>`; HQ prompts the pane when the event is recorded.

| Event | Who waits |
|---|---|
| `step.ready` | The Team lead, or the role the graph names |
| `escalation` | The Manager |
| `setup.verified` | The first Manager, before `hq start milestone` |
| `owner-request` | The Manager of the latest released batch |
| A pull request ready, a Milestone merged | The Manager |
| A Blocker answered | The role that raised it |
