# Delivery

| Field | Value |
|---|---|
| Purpose | Turn one Milestone into merged work whose proof the Manager can judge without trusting anyone's word |
| Accepts | One Milestone from the Milestone Map |
| Produces | That Milestone merged, with its milestone report |
| Run by | A [Team lead](../roles/team-lead.md) for each Milestone, with the agents it starts. The [Manager](../roles/manager.md) oversees: it runs Brief and Examine, and its Steps in Research, Review and Close. The Manager also runs Agent Quick Triage, and Owner Decision with the owner. A Team lead runs Repair |
| Contains | 1 Brief, 2 Research, 3 Build, 4 Harden, 5 Review, 6 Prove, 7 Examine, 8 Close, 9 Agent Quick Triage, 10 Owner Decision, 11 Repair |
| Done when | The Milestone's pull request is merged into its Batch Branch, the cleanup is verified, the milestone report is sent, and the Pit Stop after the Milestone has ended. The Manager approves the merge |
| Skills | none: the Steps name their skills |

Stages 1 to 8 are the Milestone Flow. Delivery runs it once for each Milestone of the Milestone Map. Stages 9 to 11 are the Pit Stop, which follows each Milestone Flow. The two together are one Delivery Cycle.

The next Milestone's Brief starts only when the Pit Stop has ended. The Pit Stop after the Release Batch's last Milestone ends before Release starts, so the repaired Machinery is released with the batch.

```mermaid
flowchart LR
    Brief["1 Brief"] --> Research["2 Research"]
    Research --> Build["3 Build, once for each Task"]
    Build --> Harden["4 Harden"]
    Harden --> Review["○ 5 Review, in Rounds"]
    Review --> Prove["6 Prove"]
    Prove --> Examine["7 Examine"]
    Examine --> Close["8 Close"]
    Close --> Triage["9 Agent Quick Triage"]
    Triage --> Decision["○ 10 Owner Decision"]
    Decision --> Repair["○ 11 Repair"]
```

Legend: ● the owner is always needed in this Stage. ○ the owner is needed only on some paths. No dot: the owner takes no part.

Owner Decision needs the owner whenever it runs. It is hollow because a Pit Stop with no Triage Card does not run it. Repair is hollow because, as in Review, the owner is needed only when a finding still open at the end of its Form Check is a real risk.

Five rules hold in every Stage:

- **A report is a claim.** Whoever receives a report checks the work behind it: the Team lead reads each diff and each test output itself, and the Manager examines the pull request and reruns its proof. The reason: an agent that reports its own work cannot see what it missed.
- **The Milestone lives on the Batch Branch.** The Milestone's branch is cut from its Release Batch's Batch Branch, and its pull request merges back into the Batch Branch, never into the main branch. The reason: the main branch holds released work only, so one Release Batch can be released while another is still in Delivery. When another Release Batch is released, the Batch Branch takes in the main branch, as [Release](release.md#release) says. The Manager then tells the Team lead of a Milestone under way, and the Team lead takes the Batch Branch into the Milestone's branch, by a merge, before it goes on.
- **A spec that is wrong stops the work it touches.** When the Team lead finds the spec wrong, or missing a decision the Milestone needs, it tells the Manager, and the Manager starts a run of Planning for a Spec Correction. [Planning](planning.md) says how that run goes, and [Decomposition](decomposition.md) then gives the Milestone the changed spec section. The Tasks that need the answer wait until then, and go on from the Step they stopped at. A Task that the answer cannot change goes on meanwhile. When Planning finds that the change adds scope, it is no Spec Correction: it goes to the Work Request Pool, as [Request Classification](planning.md#request-classification) says, and the Tasks that waited go on without it. Either way the Manager, which started the run, tells the Team lead how it ended: it gives the changed spec section, or says that the request went to the Work Request Pool.
- **Friction is written down, not fixed.** Friction is anything in the Machinery or the tools that cost the work time or quality. Such things are an instruction that was unclear or wrong, a rule that did not fit or did not hold, a tool that failed, a check that was slow or flaky. A fault in the product is not friction.
  - **A Friction Report** is one finding of friction met in the work, in one file. The file is in the project's Machinery Friction Inbox, a folder in the repository that the project's Project Choices name. It says what happened, concretely: the command, the file or the rule. It says what that cost, and, when the writer knows, what would have prevented it.
  - **The Team lead writes them on the Milestone's branch,** for friction it met itself, for friction its agents name in their reports, and for each break of a rule of the Machinery, not of the spec, that it finds in its agents' work, named or not. The reason: the rule did not hold the agent, even when nothing broke. A note in the project's backlog does not take a Friction Report's place. They arrive in the inbox when the Milestone's pull request is merged. Nothing is extracted from reports afterwards.
  - **Until Release starts, the Manager writes one at once** for friction it met itself, and for friction told to it by a role that has no Milestone's branch to write on: a role the Manager started outside a Milestone, or a Team lead after its Result Recording. Each goes into the inbox on the Batch Branch, in a pull request that holds records only, which the Manager reads by [the rule on publishing](#delivery) and merges itself. The reason: what the Manager only remembers is lost when its session ends.
  - **Friction met in Release or in Feedback** is written as a Friction Report on the main branch, in a pull request that holds records only, as [Release](release.md#release) and [Feedback](feedback.md#feedback) say. It reaches a Release Batch when that batch's Batch Branch is cut from the main branch, and waits in the inbox for the batch's first Pit Stop.
  - **Nobody changes the Machinery outside [Repair](#repair).** The reason: a change to the rules under running work is unproven, and it takes the Milestone's time. The Pit Stop decides it, with the owner.
  - **The one exception.** Friction that stops the Milestone's work gets the smallest fix that unblocks it, at once, and no more. The Team lead decides it. When that fix changes the Machinery, the Team lead asks the Manager first. The Friction Report is still written and says what was done, so that the Pit Stop decides the lasting fix.
  - **An idea is not friction.** An idea that nobody has met as a problem is a Machinery Idea Draft, kept in the project's backlog. It gets no Friction Report.
- **Nothing secret or private is published.** This rule holds in every Phase, wherever a role pushes, opens a pull request or attaches a file to one. A pull request that holds records only is no exception.
  - **All of it is read first.** Before anything is pushed, or attached to a pull request, whoever publishes it reads all of it for anything secret or private: each commit being pushed, and each file attached to the pull request, not only the committed ones.
  - **Each commit is read, not only the final diff.** A commit is read for its own changes, not only for the difference between the first and the last. The reason: a Milestone is merged keeping its commits, so something added in one commit and removed in a later one is still published.
  - **A binary file is read for what it carries.** A binary file, such as an image, a video, an audio file, a PDF, an archive or an office document, shows nothing in a diff. For each one a commit adds or changes, and each one attached, whoever publishes it reads its readable strings, and for media also its container and stream metadata (`ffprobe -show_format -show_streams`).
  - **An archive or an office document is opened.** It is compressed, so its readable strings do not show what it holds. Each file in it is read as this rule says.
  - **A private identifier** includes a generation or account ID from a provider, a device name, a location and an author.
  - **Synthetic media made by a committed command is preferred** to media downloaded from a provider or taken on a device, because nothing outside the command goes into it. Its metadata is still read.
  - **What would publish any of these is not pushed or attached.** It is stopped and goes one level up: to the Team lead for the agents it started, to the Manager for a Team lead or another role it started, and to the owner for the Manager and for the Product Analyst in Feedback.
  - The reason: a diff cannot show what a binary file carries, and what is published cannot be taken back.

## Tunable values

| Name | Value | Meaning |
|---|---|---|
| Milestone Task Limit | 8 | The most Tasks one Milestone may be cut into. There is no least number |
| Task Criteria Limit | 5 | The most acceptance criteria one Task may have |
| Task File Limit | 8 | The most files one Task may change, not counting test files |
| Referee Round Limit | 3 | The most Referee Rounds one Task may take before its open failures go to the Team lead |
| Review Round Limit | 3 | How many Rounds of Review run before the Manager decides whether more run, as [Review](#review) says |
| Review Round Ceiling | 10 | The most Rounds of Review in all, as [Review](#review) says |
| Milestone Report Picture Limit | 6 | The most pictures from the Proof Walk in one milestone report |
| Factory Default Task Way | Contract First | The Task Way the factory gives a project to write as its Default Task Way, when the project has no reason to choose another. One of the three Task Ways |
| Pit Stop Triage Card Limit | 5 | The most Triage Cards the owner is shown in one Pit Stop that is not a Catch-up |
| Pit Stop Skip Limit | 2 | The most times one Friction Report may get the outcome Skip |
| Pit Stop Catch-up Interval | 3 | How many Pit Stops lie from one Catch-up to the next, the next Catch-up counted |
| Pit Stop Catch-up Inbox Limit | 15 | A Pit Stop is also a Catch-up when the Machinery Friction Inbox holds more open Friction Reports than this |
| Repair Form Check Pass Limit | 5 | The most passes one Form Check may take before the findings still open go to the Manager, for a change to existing Machinery files |
| Repair Form Check Large Change Pass Limit | 10 | The most passes one Form Check may take before the findings still open go to the Manager, for a large change, counted for each of its parts |
| Behaviour Check Runs Per Side | 3 | How many times a Behaviour Check runs its scenario on the old instructions, and as many on the new ones, unless its probe is ruled right, as [the Behaviour Check](#behaviour-check) says |
| Behaviour Check Attempt Limit | 2 | The most times a Behaviour Check runs for one Machinery Improvement Order before the Manager decides how the order goes on |

## Brief

| Field | Value |
|---|---|
| Purpose | Hand one Milestone to the Team lead that will own it |
| Accepts | One Milestone from the Milestone Map |
| Produces | The Milestone's brief, held by its Team lead |
| Run by | Manager |
| Contains | 1 Milestone Start Check, 2 Milestone Briefing |
| Done when | A Team lead holds the brief and works on the Milestone's branch |
| Skills | none: the Steps name their skills |

### Milestone Start Check

| Field | Value |
|---|---|
| Purpose | Keep a Milestone from starting on work that is not there yet |
| Accepts | One Milestone from the Milestone Map |
| Produces | The Milestone, confirmed ready to start |
| Run by | Manager |
| Contains | none: a Step has no children |
| Done when | Every Milestone this one depends on is merged into the Batch Branch, and every line of the Pit Stop log carries the mark that its Pit Stop has ended |
| Skills | none: the check reads the Milestone Map and the Batch Branch |

A Milestone that fails this check does not start. The Manager takes up the next Milestone of the Milestone Map that passes it, or waits.

### Milestone Briefing

| Field | Value |
|---|---|
| Purpose | Give the Team lead everything it cannot find out alone |
| Accepts | The Milestone, confirmed ready to start |
| Produces | The Milestone's brief, held by its Team lead |
| Run by | Manager |
| Contains | none: a Step has no children |
| Done when | The Manager has started one Team lead with the brief, in a worktree of its own, and the Milestone's branch is cut from the Batch Branch |
| Skills | none: the brief is written from the Milestone Map and the spec |

The brief holds:

- The role, with its file: [Team lead](../roles/team-lead.md).
- The Milestone and the spec sections it delivers.
- The decisions already made that the Team lead may not reopen.
- The Batch Branch.
- The Manager's model, which each Task's Evaluation Case records.
- Any limit the Manager sets for this Milestone.

Three cases add to the brief:

- **A design record is among what the Team lead reads.** A design record is a dated record of a design conversation, whose later sections change earlier ones without editing them. The brief says: inside the record, a later section wins over an earlier one it contradicts, and a section wins over its row in the record's table of decisions, if it has one. The Team lead passes this on in the brief of every agent that reads the record. A disagreement this does not settle goes to the Manager. The reason: a reader that stops at the first section or at the table follows a decision that a later section changed.
- **The Milestone writes rules from a design record.** The brief says so and asks for a records map, because a design record says what a Step produces but rarely where it lives or who merges it. In Research, before the first Task is built, the Team lead writes one line for each record or file the new rules say someone writes, keeps or reads: the branch and the file it lives on, who writes it, who merges it, and which later Step reads it. It keeps the lines in the Milestone's entry in the project's backlog, and sends the ones the design record cannot fill to the Manager in one message. Build starts once the Manager has answered, if the Team lead sent any. The Team lead passes the lines on in the brief of each Engineer who writes the rules.
- **Team leads of different Release Batches work at the same time on one set of files,** such as several documents written as one set. Inside one Release Batch the Milestones run one at a time, so this arises only across batches. Each brief lists what the Milestones share: the conventions they all follow, each name or value one Milestone uses and another owns, with its owning file, what each Milestone's files must say for the others' to work, and how one hands another what it must do: in a file on a branch the other can read once the writing Milestone merges, or through the Managers.
  - A Team lead does not settle a shared item alone. Its question goes to its own Manager, which settles it with the other batch's Manager: itself where it can reach that Manager, and through the owner where it cannot. Each Manager passes the answer to its own Team lead.
  - When a Milestone in the set merges, its Manager tells the other Manager, which tells its Team lead.
  - The reason: two Team leads that each settle a shared item alone write two answers to one question.

## Research

| Field | Value |
|---|---|
| Purpose | Understand the Milestone before anything is built, and cut it into Tasks while that understanding is fresh |
| Accepts | The Milestone's brief |
| Produces | The Milestone's Tasks, examined by the Manager |
| Run by | Team lead. The Manager runs the last Step |
| Contains | 1 Milestone Study, 2 Task Cutting, 3 Task Way Choice, 4 Task Examination |
| Done when | The Manager has approved the Tasks |
| Skills | none: the Steps name their skills |

Tasks are cut here and not in Decomposition. The reason: Tasks cut long before they are built go stale as earlier Milestones change the code, and they would be cut without what the Team lead learns in this Stage.

### Milestone Study

| Field | Value |
|---|---|
| Purpose | Build the context that the Team lead will hand to each Engineer |
| Accepts | The Milestone's brief |
| Produces | The Milestone Notes, in their first form |
| Run by | Team lead, with [Scouts](../roles/scout.md) when it needs them |
| Contains | none: a Step has no children |
| Done when | The Team lead has read every spec section of the Milestone and the code each one touches, the Milestone Notes hold the traps it found and how the work will be proven, and the Milestone's entry in the project's backlog is marked as under way, on the Milestone's branch |
| Skills | none: the Step is reading the spec and the code |

[The Team lead's file](../roles/team-lead.md#milestone-notes) says what the Milestone Notes hold.

### Task Cutting

| Field | Value |
|---|---|
| Purpose | Cut the Milestone into pieces that one Engineer can finish and prove alone |
| Accepts | The Milestone's brief and the Milestone Notes |
| Produces | The Milestone's Tasks, in the order they will be built |
| Run by | Team lead |
| Contains | none: a Step has no children |
| Done when | Every acceptance criterion of the Milestone belongs to a Task, every Task passes the five Task Tests, and the Tasks number at most the Milestone Task Limit |
| Skills | `planning-and-task-breakdown`. Without it, the Team lead lists what depends on what, then cuts Tasks until each passes the Task Tests |

Each Task gets an entry under the Milestone's entry in the project's backlog, where [Decomposition](decomposition.md#milestone-recording) recorded the Milestone.

The Task Tests, run on every Task. A Task that fails one is fixed, most often by being split or merged with another:

1. **One outcome.** The title names one change someone could observe. An "and" in the title means two Tasks.
2. **Few criteria.** The Task has at most the Task Criteria Limit of acceptance criteria, and each one can be tested.
3. **Each criterion names its proof.** The proof is the test or the command that shows the criterion holds.
4. **Small footprint.** The Task changes at most the Task File Limit of files, inside one area of the code. For a Task that changes the Machinery, this test reads "one principle" in place of the file count, because one change to an instruction can rightly touch many files.
5. **Stands alone.** Once the Task is merged, the build and the tests stay green without waiting for another Task.

Two more rules for cutting:

- **A Task has a lower bound.** A Task changes something someone could check. Adding a type or renaming a helper is part of a Task, not a Task. The reason: every Task costs a full brief and a check.
- **A Milestone that does not fit goes up.** When the Milestone cannot be cut within the Milestone Task Limit, the Team lead tells the Manager before Build starts. It does not cut larger Tasks to fit.

A Task is not sized by time or by tokens. An agent cannot check a time estimate, and token counts change with the model.

### Task Way Choice

| Field | Value |
|---|---|
| Purpose | Give each Task as much strictness as its risk calls for, and no more |
| Accepts | The Milestone's Tasks |
| Produces | The Milestone's Tasks, each with its Task Way and its answers to the Way Signals |
| Run by | Team lead |
| Contains | none: a Step has no children |
| Done when | Every Task names its Task Way and holds one line of answer for each Way Signal |
| Skills | none: the Step is answering the Way Signals |

[Build](#build) describes the three Task Ways. From strictest to loosest they are Contract First, Test First, Build then Test.

The Way Signals, answered for each Task:

| # | Way Signal | When the answer is yes |
|---|---|---|
| 1 | Does the Task add or change an interface that something else uses: another Task, another Milestone, or an outside caller? A public API, a tool schema, a database schema and a file format are such interfaces. | Contract First |
| 2 | Does the Task touch authentication, permissions, money or cost, or delete data? | Contract First |
| 3 | Is one of its criteria about an error that crosses a boundary: what a caller sees when something fails? | Contract First |
| 4 | Is every criterion a behaviour that a test can check before the code exists? | Test First is allowed, when 1 to 3 are all no |
| 5 | Can the behaviour not usefully be tested before the code exists? Visual layout, wiring that only joins finished parts, and a spike whose code is thrown away are such cases. | Build then Test is allowed, when 1 to 3 are all no |

How the Team lead picks:

- **The answers set the loosest Task Way the Task may take.** A yes to 1, 2 or 3 means Contract First, whatever else is true.
- **The Team lead starts from the project's Default Task Way.** A project with no reason to choose another writes the Factory Default Task Way there.
- **A looser Task Way than the default needs the answers to allow it.** The answers written in the Task are the reason.
- **A stricter Task Way than the default is always allowed.** The Task says why in one line.
- **When the Team lead is not sure, it takes the stricter reading.** An unsure answer to 1, 2 or 3 is a yes. Between two Task Ways that both seem to fit, it picks the stricter one.

The answers are one line each, so that they are quick to write and quick to check. The reason for writing them in every Task: a default that is waved away with copied text protects nothing, and the Manager can only check answers it can read.

### Task Examination

| Field | Value |
|---|---|
| Purpose | Catch a wrong cut before anything is built on it |
| Accepts | The Milestone's Tasks, each with its Task Way and its answers to the Way Signals |
| Produces | The Milestone's Tasks, examined by the Manager |
| Run by | Manager |
| Contains | none: a Step has no children |
| Done when | The Manager has checked each Task against the Task Tests and each answer to the Way Signals against the Task, and approves. What does not hold goes back to the Team lead, which cuts again or picks again |
| Skills | none: the Step is checking the Tasks against the rules above |

This Step runs again later for any Task that is cut again or whose criteria change. That can happen:

- after a Spec Correction;
- after a request for a Spec Correction that turned out to add scope and went to the Work Request Pool, when a Task that waited for it must change;
- after a Contract Side verdict on a Task worked Test First;
- when the Team lead, at the Referee Round Limit, cuts the Task again or changes its criteria.

Such a Task is not built further until the Manager has approved it again.

## Build

| Field | Value |
|---|---|
| Purpose | Build each Task and prove it, by the Task Way picked for it |
| Accepts | The Milestone's Tasks, examined by the Manager |
| Produces | The Milestone's Tasks, each one a commit on the Milestone's branch with its tests green |
| Run by | Team lead, with the Implementer, the Tester and the Referee |
| Contains | 1 Task Contract Writing, 2 Task Contract Examination, 3a Blind Test Writing, 3b Code Writing, 4 Refereeing, 5 After-code Test Writing, 6 Task Check and Commit. A Task runs only the Steps of its Task Way, as the table below says |
| Done when | Every Task of the Milestone is committed on the Milestone's branch |
| Skills | none: the Steps name their skills |
| Rounds | One Round takes one Task through its Task Way. The Tasks are taken one at a time, in their order. The Rounds end when the last Task is committed. Build has no limit of its own: the Milestone Task Limit bounds the Tasks |

The Steps of this Stage are fixed. Each Task Way runs some of them, in the order of their numbers. Harden and the Stages after it are the same for every Task Way.

| Task Way | Steps it runs | What it buys | What it costs |
|---|---|---|---|
| Contract First | 1, 2, 3a with 3b, 4, 6 | A mistake in an interface is caught before any code exists | What Test First costs, and one more examination for each Task |
| Test First | 3a with 3b, 4, 6 | The tests come from the criteria, not from the code | A Tester and a Referee for each Task |
| Build then Test | 3b, 5, 6 | The fewest agents and turns | The tests tend to confirm the code as written |

In Contract First and Test First, two Engineers work from the same input without seeing each other's work, and the Referee joins what they made:

- **The shared input** is the Task Contract in Contract First, and the Task's criteria in Test First. Where a rule of this Stage says "the Task Contract", read "the criteria" for a Task worked Test First.
- **A contract that cites earlier clauses comes with them.** The Team lead gives every agent it briefs with such a contract, the Engineers and the Referee, the earlier clauses the contract cites, and not every earlier contract in full. The reason: the cited clauses are all of the history the work depends on, and a whole earlier contract costs a reader its length for clauses the Task does not touch.
- **The Implementer never sees the tests. The Tester never sees the code the Implementer writes for the Task.** Each works in its own worktree, which starts from the Milestone's branch as it is when the Task starts.
- **The reason:** tests written beside the code confirm the code. Tests written from the contract alone check the contract.

In Build then Test there is no Tester and no Referee. The Implementer writes its own tests.

Every Step that writes tests follows these rules on how the tests are laid out and which cases they pin: [Blind Test Writing](#blind-test-writing), [After-code Test Writing](#after-code-test-writing), Harden's [Edge-case Search](#edge-case-search), and each fix that adds a test. The project's conventions say where its support modules live.

- **A separable part's tests go in a test file of their own.** A Task that adds a separable part, such as a mode, a command or an endpoint, to code whose tests already exist puts that part's tests in a new test file, not appended to the existing one. This holds also when the Milestone Map names one test file for the code: the first part's tests go there, and each later part gets a file of its own. What the test files of the same code share, such as fixtures, fakes, builders and constants, lives in a support module that they import. A test file never copies it or defines it again, and a helper that only one file uses is moved into the support module when a second file needs it. The reason: one file per part keeps each file within what an agent can read; a name defined again in a file where it is already defined or imported stops the whole file from parsing; and a copy drifts from its original.
- **A shared helper's failure matrix is pinned once.** When several call sites share a helper, such as one request helper, the helper's failure matrix, for example a transport error, each status class and a malformed body, is pinned in full once: through the helper itself or through one call site. Each other call site gets one case for each distinct way it handles a failure, or a single failure case when it handles them all alike. It gets no cross product of inputs and no copy of the matrix. The reason: a matrix repeated at each call site multiplies the tests to read without pinning anything new, and one fault then fails hundreds of tests at once. A call site's own mishandling of one failure class is left to [Edge-case Search](#edge-case-search), which looks for behaviour no test pins.

Two records go into each Task's commit, for the Task's Evaluation Case, as [Factory evaluation](../factory-evaluation.md#what-is-captured) says:

- **A Task's start is written down.** When the Team lead starts a Task's first Assignment, it writes in the Task's entry in the project's backlog the commit the Task starts from and the time. The Task's commit carries them. The reason: [Evaluation Case Recording](#evaluation-case-recording) needs both, and neither can be read back afterwards with certainty.
- **The approved Task Contract is kept** in the Task's entry, as it was last approved, and is committed with the Task. The reason: the Task's Evaluation Case points at it.

### Task Contract Writing

| Field | Value |
|---|---|
| Purpose | Fix the Task's interface before anyone builds or tests against it |
| Accepts | One Task and the context the Team lead hands on |
| Produces | The Task Contract, as a draft, with the Implementer's report that marks each fact about an outside system it did not run |
| Run by | [Implementer](../roles/implementer.md) |
| Contains | none: a Step has no children |
| Done when | The contract states the Task's inputs, its outputs, its errors and the interface it touches, with the names and shapes a caller will use |
| Skills | none: the contract is written from the Task's criteria and the spec |

This is one Assignment. It writes the contract and no code.

- **A clause asks for the cases whose outcome differs.** A contract's clauses name the inputs that lead to different outcomes, not every combination of inputs. A contract that uses a shared helper whose failure matrix is already pinned says so and cites the earlier clause that asked for that matrix, not the tests, which the Implementer who writes it does not see; for each of this Task's call sites it asks only for the failure cases that [the rules of Build](#build) give a call site of a helper already pinned. The reason: the tests follow the contract, so a contract that asks for a cross product gets one.
- **A contract cites the earlier clauses it touches, and restates none it leaves.** The contract of a Task that extends a part an earlier Task built names, by reference, each earlier clause it changes or depends on: the ID of the latest Task whose contract wrote that clause out, so that a clause a later Task rewrote is cited in its current form, and the clause, which that Task's entry keeps as [the rules of Build](#build) say. A clause it changes is written out in its new form. A clause it leaves as it is, it does not restate. A clause cited only because the Task depends on it is context: it gets no new test, and the clauses the tests must cover are the ones this contract writes out, each changed earlier clause among them. The reason: a contract that restates every earlier one grows with each Task, and every Engineer who reads it pays for the whole history.
- **The report marks each fact about an outside system that the Implementer did not run.** A clause may state a fact about an outside system, such as the error a database raises, what a library returns, or what a service answers. The Implementer's report names each such fact the contract states that it did not run, with the clause that states it. The reason: both Engineers build against the fact as written, so a wrong one costs a Referee Round and two reworks once code exists; the mark tells the Team lead which facts to run in [Task Contract Examination](#task-contract-examination).

### Task Contract Examination

| Field | Value |
|---|---|
| Purpose | Catch an interface mistake while it costs one page to fix |
| Accepts | The Task Contract, as a draft, with its writer's report |
| Produces | The Task Contract, approved by the Team lead |
| Run by | Team lead |
| Contains | none: a Step has no children |
| Done when | The contract passes the checks below, and the Team lead approves. A clause that a run or the documentation shows wrong, the Team lead corrects; a contract that does not hold otherwise goes back to Step 1 |
| Skills | none: the Step is reading the contract against the criteria, and running the facts its writer did not run |

The Team lead checks that:

- every criterion of the Task can be traced to a clause of the contract;
- every clause gives the names and shapes a caller will use;
- no clause asks for a cross product of inputs, or for a shared helper's failure matrix already pinned, as [Task Contract Writing](#task-contract-writing) says;
- the contract cites by reference each earlier clause it changes or depends on, and restates none it leaves as it is, as [Task Contract Writing](#task-contract-writing) says;
- each fact about an outside system that the writer's report marks as not run has been run by the Team lead, or checked against the system's documentation when it cannot be run, and its clause states what the run or the documentation showed, as below.

**The Team lead runs each fact marked as not run, before it approves.** It runs the fact against the outside system, such as a statement against a test database or a call into the installed library. A fact it has no means to run, such as an answer of a paid service it may not call, it checks against the outside system's own documentation instead: the clause cites the page and the quote it rests on, read as the tool's mechanics file says documentation is read, and the Team lead records the fact in the Milestone Notes as not run, with that source, so that the Milestone's Proof Walk, or a real call, runs it later. When the run or the documentation shows the clause wrong, the Team lead corrects the clause to what it showed. The reason: a fact about an outside system that nobody checked is not approved into a contract, and running it here costs one run, while a wrong fact found after code exists costs both Engineers a rework.

### Blind Test Writing

| Field | Value |
|---|---|
| Purpose | Get tests that check the contract and not the code |
| Accepts | The Task Contract, approved by the Team lead, and the context the Team lead hands on |
| Produces | The Task's tests |
| Run by | [Tester](../roles/tester.md) |
| Contains | none: a Step has no children |
| Done when | Every clause the contract writes out has a test, a changed earlier clause among them, and each test fails in the Tester's worktree, where the Task's code does not exist. An earlier clause cited only as context gets no new test |
| Skills | `test-driven-development`. Without it, the Tester writes one failing test for each clause the contract writes out and confirms that it fails for want of the code |

The tests follow [the rules of Build](#build) on test files and on a shared helper's failure matrix.

### Code Writing

| Field | Value |
|---|---|
| Purpose | Build what the Task asks for |
| Accepts | The Task Contract, approved by the Team lead, and the context the Team lead hands on. In Build then Test, the Task's criteria take the contract's place |
| Produces | The Task's code |
| Run by | [Implementer](../roles/implementer.md) |
| Contains | none: a Step has no children |
| Done when | The code covers every clause of the contract, and the project's static checks pass |
| Skills | `incremental-implementation`. Without it, the Implementer builds the Task in small pieces and runs the static checks after each |

### Refereeing

| Field | Value |
|---|---|
| Purpose | Find out whose side each failure is on, without filling the Team lead's context with test output |
| Accepts | The Task's code, the Task's tests and the Task Contract |
| Produces | The Referee Verdict |
| Run by | [Referee](../roles/referee.md) |
| Contains | none: a Step has no children |
| Done when | The Referee has joined the code and the tests, run the tests, and reported either green or every failure with its side |
| Skills | none: the Step is running the tests and reading each failure against the contract |

One pass of this Step is one Referee Round. The Team lead acts on the Referee Verdict:

| The verdict says | What happens next |
|---|---|
| Green | Step 6 |
| Code Side | The Implementer reworks the code in a new Assignment. Its brief holds the failing case as the Referee described it: in the contract's terms, never as the test's code. The reason: an Implementer that sees the test can write to the test |
| Test Side | The Tester reworks the test in a new Assignment. Its brief holds the clause that the Referee says the test misread |
| Contract Side | The Team lead fixes the Task Contract, and both Engineers rework from the fixed contract |

- One verdict can hold failures on more than one side. Each side reworks its own.
- After the rework, the Referee runs again: a new Referee Round.
- **The limit.** A Task takes at most the Referee Round Limit of Referee Rounds. When the last one allowed is not green, no further Referee Round starts. The open failures go to the Team lead, which reads them itself and decides what changes: the contract, the cut of the Task, or an Engineer's brief. A Task that is cut again, or whose criteria change, goes to the Manager first, as [Task Examination](#task-examination) says. The Task then runs its Task Way again from the Step that the decision changed, with its count of Referee Rounds started anew. The reason for the limit: a Task that does not settle has a fault that neither Engineer can see from its side.

### After-code Test Writing

| Field | Value |
|---|---|
| Purpose | Pin the behaviour of code that could not usefully be tested before it existed |
| Accepts | The Task's code |
| Produces | The Task's code with its tests |
| Run by | Implementer |
| Contains | none: a Step has no children |
| Done when | Every criterion that a test can check has a test, the tests pass, and the code is fixed wherever a test showed it wrong |
| Skills | none: the tests are written from the Task's criteria |

The Implementer may run this Step and Step 3b in one Assignment. The tests follow [the rules of Build](#build) on test files and on a shared helper's failure matrix.

### Task Check and Commit

| Field | Value |
|---|---|
| Purpose | Turn the Engineers' reports into a proven Task on the Milestone's branch |
| Accepts | The Referee Verdict, when it is green. In Build then Test, the Task's code with its tests |
| Produces | The Task as one commit on the Milestone's branch, with its tests green |
| Run by | Team lead |
| Contains | none: a Step has no children |
| Done when | The Team lead has read the diff and the test output itself, the proof of every criterion of the Task has run green, the Task is one commit on the Milestone's branch, the Task's entry holds the records [Build](#build) asks for, and the Milestone Notes are current |
| Skills | none: the Step is reading a diff and running the proofs |

In Contract First and Test First, the commit is the work the Referee joined: the Referee Verdict says where it is, and the Team lead brings it onto the Milestone's branch.

What the Team lead finds wrong is not fixed outside the Task Way. In Contract First and Test First it goes back as the Referee Verdict's sides do: to the Implementer or to the Tester, and then through a new Referee Round. In Build then Test it goes back to the Implementer.

What proves a Task is light: the tests that pin its behaviour, and their result. The full proof belongs to the Milestone: the milestone evidence, gathered in [Harden](#harden) and [Prove](#prove).

## Harden

| Field | Value |
|---|---|
| Purpose | Check the finished Tasks together: at their edges, as the whole feature, and for tidiness |
| Accepts | The Milestone's Tasks, each one a commit on the Milestone's branch |
| Produces | The Milestone, hardened: its edge cases tested, its Proof Walk written and green, its code tidy |
| Run by | Team lead, with the Edge-case Tester, the Implementer and the Polisher |
| Contains | 1 Edge-case Search, 2 Proof Walk Run, 3 Harden Fixes, 4 Milestone Tidying |
| Done when | The tests and the Proof Walk are green on the tidied code |
| Skills | none: the Steps name their skills |

From this Stage on, the Engineers work on the Milestone's branch, one at a time. The Team lead checks each Engineer's change before the next Step starts, and the change is then a commit on the Milestone's branch.

### Edge-case Search

| Field | Value |
|---|---|
| Purpose | Find the behaviour that no test pins yet, now that the code exists |
| Accepts | The Milestone's Tasks, each one a commit on the Milestone's branch |
| Produces | The Milestone's branch with its edge-case tests, each failing case listed |
| Run by | [Edge-case Tester](../roles/edge-case-tester.md) |
| Contains | none: a Step has no children |
| Done when | Every edge case that the project's Rigor Level puts in scope has a test or is listed as failing, and every edge case left out on purpose is named with the reason |
| Skills | none: the Step probes the code and writes the missing tests |

The tests follow [the rules of Build](#build) on test files and on a shared helper's failure matrix.

### Proof Walk Run

| Field | Value |
|---|---|
| Purpose | Show that the real feature works, in a form the Manager can run again |
| Accepts | The Milestone's branch with its edge-case tests, each failing case listed |
| Produces | The Milestone's branch with its Proof Walk, each failing case listed |
| Run by | Edge-case Tester |
| Contains | none: a Step has no children |
| Done when | The script uses the feature once for each acceptance criterion of the Milestone, every proof has been shown able to fail, and each criterion is green or listed as failing |
| Skills | none: the Step uses the feature on the local stack and records what happens |

The rules of a Proof Walk:

- **The real feature on the real local stack.** It uses the feature once for each acceptance criterion, and covers the normal path and the edge cases that would hurt most.
- **The form follows the surface.** A screen gives screenshots. An API call gives the real request and response. A background job gives its log lines and the stored rows before and after.
- **It is a script that can be run again.** The reason: the Manager reruns it and does not have to trust pictures.
- **Each proof is shown able to fail.** The feature is broken on purpose in a scratch copy, and the proof goes red there. A proof that cannot fail proves nothing.
- **The Engineer that built the work does not do it.** The Edge-case Tester does.
- **Where it is kept.** The script and its text output are committed. Pictures and short videos are attached to the pull request, outside the repository, and each is read before it is attached, by [the rule on publishing](#delivery). The data is synthetic, and no picture shows a secret.

### Harden Fixes

| Field | Value |
|---|---|
| Purpose | Close each gap that Steps 1 and 2 found |
| Accepts | The Milestone's branch with its Proof Walk, each failing case listed |
| Produces | The Milestone's branch with no failing case left |
| Run by | Implementer |
| Contains | none: a Step has no children |
| Done when | Every listed case has a fix and a test that would have caught it, and the Edge-case Tester has run again the check that failed and found it green |
| Skills | none: the fix is written from the failing case |

This Step runs only when Step 1 or Step 2 listed a failing case. When neither did, the branch already has no failing case left, and Step 4 follows Step 2.

### Milestone Tidying

| Field | Value |
|---|---|
| Purpose | Leave code that the next reader can follow, before the Reviewer reads it |
| Accepts | The Milestone's branch with no failing case left |
| Produces | The Milestone, hardened |
| Run by | [Polisher](../roles/polisher.md) |
| Contains | none: a Step has no children |
| Done when | The tidying changes no behaviour, and the tests and the Proof Walk are green after it |
| Skills | none: the Step removes duplication and dead code and fixes names and comments |

Tidying comes before Review, so that nothing reaches the Batch Branch that no Reviewer read.

## Review

| Field | Value |
|---|---|
| Purpose | Have the Milestone read by an agent that does not share its makers' view of it |
| Accepts | The Milestone, hardened |
| Produces | The Milestone, reviewed |
| Run by | Team lead, with a fresh [Reviewer](../roles/reviewer.md) in each Round. The Manager runs the last Step |
| Contains | 1 Reviewer Briefing, 2 Milestone Review, 3 Review Fixes, 4 Open Findings Decision. Steps 1 to 3 are one Round. Step 4 runs only when the last Round allowed did not approve |
| Done when | A Round's Reviewer approves with no finding that must be fixed, or the Manager has settled every finding still open |
| Skills | none: the Steps name their skills |
| Rounds | One Round is one fresh Reviewer's review and the fixes that follow it. The Rounds end when a Reviewer approves. From the Review Round Limit on, the Reviewer's report of a Round that did not approve goes to the Manager before Review Fixes. The Manager may grant a next Round while [the findings fall](../GLOSSARY.md#the-framework) and no finding is a real risk to what the owner wants protected. When it grants one, Review Fixes runs and the next Round follows. When it does not, this Round is the last Round allowed so far, and its findings go to the Open Findings Decision. It grants none when a Round's findings do not fall, when a finding is a real risk to what the owner wants protected, or at the Review Round Ceiling. The reason: while the findings fall the Rounds converge, and one more Round costs less than findings settled without a fix |

### Reviewer Briefing

| Field | Value |
|---|---|
| Purpose | Start a Reviewer that knows where to look and nothing about what to think |
| Accepts | The Milestone, hardened, and the findings of every earlier Round |
| Produces | The Reviewer's brief |
| Run by | Team lead |
| Contains | none: a Step has no children |
| Done when | A Reviewer that has not seen this Milestone before is started with a brief that follows [the rules for briefing a Reviewer](../roles/reviewer.md#how-a-reviewer-is-briefed) |
| Skills | none: the brief is a short list of facts |

The Team lead keeps each Round's brief word for word. It is part of the evidence.

### Milestone Review

| Field | Value |
|---|---|
| Purpose | Find what is wrong with the Milestone before it is merged |
| Accepts | The Reviewer's brief |
| Produces | The Reviewer's report: a verdict, and each finding marked as one that must be fixed or as optional |
| Run by | Reviewer |
| Contains | none: a Step has no children |
| Done when | The Reviewer has read the whole change against the Milestone's spec sections and criteria, and has reported its verdict and its findings |
| Skills | `code-review-and-quality`. Without it, the Reviewer reads the whole change for correctness, for what the tests do not cover, and for fit with the code around it |

### Review Fixes

| Field | Value |
|---|---|
| Purpose | Close what the Reviewer found |
| Accepts | The Reviewer's report |
| Produces | The Milestone's branch with the findings fixed |
| Run by | Implementer, briefed by the Team lead |
| Contains | none: a Step has no children |
| Done when | Every finding that must be fixed has a fix and a test that would have caught it, and the tests and the Proof Walk are green |
| Skills | none: each fix is written from its finding |

- This Step runs when the Reviewer did not approve. From the Review Round Limit on, it runs only once the Manager has granted a next Round, as [the Rounds of Review](#review) say. The last Round allowed is the exception: its findings go to Step 4 as they are.
- The Team lead takes an optional finding when it is cheap and clearly right. One taken after an approval is fixed in this Step too, and the evidence names it, so that the Manager checks it in Examine.
- When the Team lead believes a finding is wrong, it checks the finding by experiment and keeps the result as evidence. It does not argue with the finding in the next brief.

### Open Findings Decision

| Field | Value |
|---|---|
| Purpose | End a Review that does not converge, by a decision |
| Accepts | The Reviewer's report of the last Round allowed, when it did not approve |
| Produces | A decision on each open finding |
| Run by | Manager |
| Contains | none: a Step has no children |
| Done when | Each open finding is decided: to be fixed, or accepted with the reason recorded. The Manager decides. A finding that is a real risk to what the owner wants protected is decided by the owner, in an escalation |
| Skills | none: the Step is a decision |

The Team lead has each finding that is to be fixed fixed as in Step 3. No further Reviewer is started: the Manager checks those fixes itself in [Examine](#examine).

## Prove

| Field | Value |
|---|---|
| Purpose | Turn the finished work into proof that someone else can check |
| Accepts | The Milestone, reviewed |
| Produces | The Milestone's pull request, with its milestone evidence |
| Run by | Team lead |
| Contains | 1 Full Verification, 2 Evidence Writing, 3 Pull Request Opening |
| Done when | The pull request is open against the Batch Branch, and the Manager has been told |
| Skills | none: the Steps name their skills |

### Full Verification

| Field | Value |
|---|---|
| Purpose | Prove the code as it now is, after every fix |
| Accepts | The Milestone, reviewed |
| Produces | The result of every check, run on the final code |
| Run by | Team lead |
| Contains | none: a Step has no children |
| Done when | The Team lead has itself run every check the project has and the Proof Walk on the last commit, and all are green |
| Skills | none: the Step runs commands and reads their output |

### Evidence Writing

| Field | Value |
|---|---|
| Purpose | Let the Manager judge from the proof alone whether the work functions |
| Accepts | The result of every check, run on the final code |
| Produces | The milestone evidence |
| Run by | Team lead |
| Contains | none: a Step has no children |
| Done when | The evidence holds every item in the list below, and the Milestone Notes are trimmed |
| Skills | none: the evidence is assembled from results that exist |

The evidence holds:

- **Each acceptance criterion** with the part of the Proof Walk, the test or the command that proves it, and the result. A criterion with no proof is listed as not proven, with the reason.
- **The full verification:** each command and its result, with counts.
- **The edge cases:** which were checked and how, and which were left out on purpose.
- **The Review:** each Round's brief word for word, its verdict, its count of findings, and of those that must be fixed.
- **Each Task's Task Way** and its count of Referee Rounds.
- **A cost line for each agent the Team lead started,** an Engineer or not. The line holds:
  - its role, or "run" or "judge" for an agent of a Behaviour Check;
  - the Task it worked on, when it worked on one, or the order and the side it ran or judged;
  - its model;
  - its tokens, its money, its tool calls, its duration and the size of its brief, as far as the tool reports them.
- **What a test cannot show,** such as a check done by hand, with what was seen.
- **The decisions the Team lead took,** each with its reason.
- **What is still open:** what is not done, not proven or put off, and where it goes.

The evidence is the Team lead's report on the Milestone. It is never left out. When a piece of work needs no proof, the evidence says so and says why. After a succession, the Team lead reads the evidence written so far from the Milestone's entry in the project's backlog, where [the Team lead it succeeded](../roles/team-lead.md#when-its-context-runs-low) wrote it.

### Pull Request Opening

| Field | Value |
|---|---|
| Purpose | Put the Milestone and its evidence where the Manager examines them |
| Accepts | The milestone evidence |
| Produces | The Milestone's pull request, with its milestone evidence |
| Run by | Team lead |
| Contains | none: a Step has no children |
| Done when | The Team lead has read each commit being pushed, each for its own changes, and each file to be attached for anything secret or private, by [the rule on publishing](#delivery), and found none, no Handoff Note is on the branch, the pull request is open against the Batch Branch with the evidence as its description and the Proof Walk's pictures attached, and the Manager has been told |
| Skills | none: the Step is a push and a pull request |

## Examine

| Field | Value |
|---|---|
| Purpose | Decide, as a skeptic, whether the proof shows that the work functions |
| Accepts | The Milestone's pull request, with its milestone evidence |
| Produces | The pull request, approved by the Manager |
| Run by | Manager |
| Contains | 1a Diff Reading, 1b Evidence Testing, 2 Approval Decision |
| Done when | The Manager has approved the pull request |
| Skills | none: the Steps name their skills |

The Manager examines. It does not review: only the independent Reviewer reviews.

### Diff Reading

| Field | Value |
|---|---|
| Purpose | Find what the evidence claims that the diff does not hold, and what the diff holds that the evidence leaves out |
| Accepts | The Milestone's pull request, with its milestone evidence |
| Produces | The Manager's list of what does not match |
| Run by | Manager |
| Contains | none: a Step has no children |
| Done when | The Manager has read the whole diff and compared it with the evidence, the Milestone's spec sections and each Task's answers to the Way Signals |
| Skills | none: the Step is reading |

### Evidence Testing

| Field | Value |
|---|---|
| Purpose | Check that each proof shows the thing it claims, and not only something near it |
| Accepts | The Milestone's pull request, with its milestone evidence |
| Produces | The Manager's list of proofs that do not hold |
| Run by | Manager |
| Contains | none: a Step has no children |
| Done when | The Manager has rerun the Proof Walk's script, and for the proofs it picked has checked that the proof would fail if the behaviour broke |
| Skills | none: the Step reruns proofs |

The Manager asks of each proof:

- Does it show the criterion, or only something near it?
- Would it fail if the behaviour broke? The Manager checks by rerunning a command, or by breaking the code in a scratch copy.
- Are the edge cases that the Rigor Level calls for covered?

### Approval Decision

| Field | Value |
|---|---|
| Purpose | End the examination with a decision the Team lead can act on |
| Accepts | The Manager's list of what does not match, and its list of proofs that do not hold |
| Produces | The pull request, approved by the Manager |
| Run by | Manager |
| Contains | none: a Step has no children |
| Done when | Both lists are empty, and the Manager has approved and given the Team lead its summary of what was delivered |
| Skills | none: the Step is a decision |

What does not hold goes back to the same Team lead, as a message. The Team lead has it fixed on the same branch, runs [Prove](#prove) again, and the Manager examines again. A fix that changes what the code does also goes through a new Round of [Review](#review) first. That Round counts toward the Review Round Limit and the Review Round Ceiling, and it needs no grant from the Manager: it runs whenever fewer Rounds than the Review Round Ceiling have run. Once the ceiling is reached, the Manager checks the fix itself, as it does after the [Open Findings Decision](#open-findings-decision).

A criterion that the evidence itself lists as not proven is not a mismatch. The Manager decides whether the Milestone can be merged without that proof, and the milestone report tells the owner.

## Close

| Field | Value |
|---|---|
| Purpose | Merge the Milestone, leave nothing behind, and tell the owner |
| Accepts | The pull request, approved by the Manager |
| Produces | The Milestone merged into its Batch Branch, with its milestone report |
| Run by | Manager, with the Team lead |
| Contains | 1 Evaluation Case Recording, 2 Result Recording, 3 Pull Request Merge, 4 Cleanup, 5 Cleanup Verification, 6 Milestone Reporting |
| Done when | The pull request is merged, the cleanup is verified, and the milestone report is sent |
| Skills | none: the Steps name their skills |

### Evaluation Case Recording

| Field | Value |
|---|---|
| Purpose | Keep each Task as an Evaluation Case while its numbers still exist |
| Accepts | The pull request, approved by the Manager |
| Produces | The pull request, with an Evaluation Case for each of the Milestone's Tasks |
| Run by | Team lead |
| Contains | none: a Step has no children |
| Done when | Each Task of the Milestone has its case file in the project's folder of Evaluation Cases, written on [the Evaluation Case Template](../templates/evaluation-case-template.md) with every cell filled or marked "not reported", in one commit on the Milestone's branch that changes only those files |
| Skills | none: the Step copies numbers and references that exist, and sorts the tests by Task |

[Factory evaluation](../factory-evaluation.md) owns what a case is and what it holds.

- **It runs after the Manager's approval,** so that the code, the tests and the evidence it reads are final.
- **It starts no agent and runs nothing again.** It copies what the Task's entry, the Team lead's brief and the milestone evidence already hold.
- **Its one judgement is which test belongs to which Task.** The Team lead sorts the Milestone's tests by [the rule on the Hidden Checks](../factory-evaluation.md#what-is-captured), and counts each Task's.
- **The case names the Milestone's pull request,** because its merge, which comes after this Step, ends the time the case measures.

### Result Recording

| Field | Value |
|---|---|
| Purpose | Make the Milestone's record say what was delivered, in the same change that delivers it |
| Accepts | The pull request, with an Evaluation Case for each of the Milestone's Tasks |
| Produces | The pull request, with the Milestone and its Tasks marked done |
| Run by | Team lead |
| Contains | none: a Step has no children |
| Done when | The last commit on the branch marks the Milestone's entry and its Tasks' entries done in the project's backlog, ticks the criteria the Manager confirmed, and records the Manager's summary in the Milestone's entry |
| Skills | none: the Step is one commit |

The Team lead never marks the Milestone done before the Manager approves.

### Pull Request Merge

| Field | Value |
|---|---|
| Purpose | Put the Milestone on its Batch Branch |
| Accepts | The pull request, with the Milestone and its Tasks marked done |
| Produces | The Milestone merged into its Batch Branch |
| Run by | Manager |
| Contains | none: a Step has no children |
| Done when | The Manager has seen that the commits made after its approval change only records: the Milestone's Evaluation Cases, Friction Reports, and the Milestone's entry and its Tasks' entries in the project's backlog. It has also seen that each Task has its case file. The pull request is merged into the Batch Branch, the Milestone's remote branch is deleted, and the Team lead has been told |
| Skills | none: the Step is a merge |

- **The Team lead never merges its own pull request.**
- **The merge keeps the Milestone's commits** in the Batch Branch's history, as they are: it is made with a merge commit, never a squash and never a rebase. The reason: each Evaluation Case names the commit its Task started from and the commit its Hidden Checks are read at, and a Replay starts from them, so they must stay reachable. For the same reason no commit of a Milestone's branch is rewritten once a Task is committed on it.
- **A Batch Branch taken in after the approval sends the pull request back.** When another Release Batch is released between the Manager's approval and this Step, the Team lead takes the Batch Branch in, and the pull request goes through [Prove](#prove) and [Examine](#examine) again. Close then starts again from its first Step, which writes the cases anew.

### Cleanup

| Field | Value |
|---|---|
| Purpose | Leave nothing of the Milestone's work lying on the machine |
| Accepts | The Milestone merged into its Batch Branch |
| Produces | The cleanup, confirmed by the Team lead |
| Run by | Team lead |
| Contains | none: a Step has no children |
| Done when | The Team lead has removed the worktrees, the local branches and the test leftovers that it, any Team lead it succeeded, and their agents created, and has told the Manager so |
| Skills | none: the Step removes what the Milestone created |

### Cleanup Verification

| Field | Value |
|---|---|
| Purpose | Check the cleanup, as every other report is checked, and let the Team lead go |
| Accepts | The cleanup, confirmed by the Team lead |
| Produces | The cleanup, verified by the Manager |
| Run by | Manager |
| Contains | none: a Step has no children |
| Done when | The Manager has itself listed the worktrees and the branches, has removed the Team lead's own worktree, has found nothing else of the Milestone's left, and no longer continues the Team lead |
| Skills | none: the Step lists what is left |

The Team lead cannot remove the worktree it works in, so the Manager, which gave it that worktree, removes it. Anything else the Manager finds left goes back to the Team lead to remove.

### Milestone Reporting

| Field | Value |
|---|---|
| Purpose | Tell the owner what was delivered, in a form the owner can take in at a glance |
| Accepts | The cleanup, verified by the Manager, and the milestone evidence |
| Produces | The milestone report |
| Run by | Manager |
| Contains | none: a Step has no children |
| Done when | The owner has been sent the report |
| Skills | none: the report is written from the evidence |

The milestone report says what was delivered, the evidence in brief, the decisions the Manager took on the owner's behalf, the pull request, and the next Milestone. It shows pictures from the Proof Walk, at most the Milestone Report Picture Limit.

## Agent Quick Triage

| Field | Value |
|---|---|
| Purpose | Rate what the Milestone taught about the Machinery, quickly and roughly, so that the owner sees only what matters most |
| Accepts | The Milestone merged into its Batch Branch. Its merge brought the Milestone's Friction Reports into the Machinery Friction Inbox, and this Stage works on the inbox |
| Produces | The Triage Cards |
| Run by | Manager |
| Contains | 1 Inbox Reading, 2 Friction Rating, 3 Triage Card Selection |
| Done when | Every open Friction Report carries its three ratings and is a Triage Card, declined, or left to wait |
| Skills | none: the Steps name their skills |

The Pit Stop starts here, when Close ends. This Stage is quick and rough: the Manager rates each Friction Report from the report alone and researches nothing. The reason: a rating only orders the queue, and the owner corrects the order when it decides.

**The Impact scale**, from worst to least:

| Impact | Means |
|---|---|
| Blocker | Stops the work or the use it touches, and there is no way around it |
| Critical | Does not stop it, but the result is wrong, lost or unsafe |
| Major | The result is right, but reaching it costs much more than it should, or needs a way around |
| Minor | A small cost or an annoyance |

**Complexity and Risk**, two more ratings, which only the Pit Stop uses:

- **Complexity**, how much work the fix is: Small, one Task; Medium, one Milestone; Large, more than one Milestone.
- **Risk**, how far a wrong fix spreads: Low, one role or one Step; Medium, several roles, or one Phase; High, every agent, or the whole factory.

**Catch-up.** In a Catch-up nothing is left to wait and nothing is skipped. The reason: a queue that is only ever skimmed from the top grows without end.

- **When.** A Pit Stop is a Catch-up in either of two cases:
  - The Pit Stop log shows that the Pit Stops since the last Catch-up, this one counted, have reached the Pit Stop Catch-up Interval. Before the first Catch-up, they are counted from the log's first line.
  - The inbox holds more open Friction Reports than the Pit Stop Catch-up Inbox Limit.
- **What changes.**
  - The Pit Stop Triage Card Limit does not hold.
  - Every open Friction Report that the Manager does not close or decline becomes a Triage Card.
  - The outcome Skip is not offered.
  - Owner Decision leaves no open Friction Report.

**The states of a Friction Report.** Each Friction Report is in one of four states, written on the report itself:

| State | Means | Written in | Ends in |
|---|---|---|---|
| Open | It waits in the inbox for a decision. It may carry its ratings and its count of Skips | When it is written, or when one that was closed as declined is seen again | [Inbox Reading](#inbox-reading), [Triage Card Selection](#triage-card-selection) or [Outcome Recording](#outcome-recording) |
| Ordered | A Machinery Improvement Order exists for it | Outcome Recording | The Result Recording of the Repair Milestone that finishes the order |
| Watching | Its order is merged and is Proven by Observation | That same Result Recording | [Inbox Reading](#inbox-reading) of the next Pit Stop |
| Closed | Nothing more happens to it. It carries a one-line reason: duplicate, solved, declined, fixed or not fixed | Several Steps, as each says | Only one closed as declined opens again, when the friction is seen again |

"Open Friction Reports" are the ones in the state Open. They are what the Pit Stop Catch-up Inbox Limit counts and what a Catch-up must empty. A Closed Friction Report stays in the folder.

The reasons a Closed Friction Report can carry:

| Reason | Means |
|---|---|
| duplicate | It repeats another Friction Report, which it names |
| solved | The friction can no longer happen, because something changed before any order was made for it |
| declined | The owner, or the Manager for a report that was no Triage Card, decided that nothing is done about it |
| fixed | Its Machinery Improvement Order was carried out and proven |
| not fixed | Its order was carried out, and the friction came back while the report was Watching |

**The Pit Stop's records are files.** The reason: the next Pit Stop may be run by another Manager, which knows only what is written.

- **Where they are written.** The Manager writes on the Friction Reports, in the Pit Stop log and in the project's backlog, on one branch that it cuts from the Batch Branch when Inbox Reading starts. It pushes that branch at the end of each Step, after reading what it pushes by [the rule on publishing](#delivery), so that a Manager in a new session finds what was written.
- **When they are merged.** The Manager merges that branch into the Batch Branch itself, in one pull request that changes nothing else, when its part of the Pit Stop ends: after Outcome Recording, or after Triage Card Selection when there is no Triage Card. It then deletes the branch.
- **Nobody examines that pull request.** It holds records and no rule, and the next Pit Stop reads each of them again.
- **The Pit Stop log** is one file in the inbox, with one line for each Pit Stop: the Milestone it followed, whether it was a Catch-up, and, once it has ended, that it has ended. That last mark is written with the Manager's records when no Repair follows, and otherwise in the Result Recording of the Repair's last Milestone.

### Inbox Reading

| Field | Value |
|---|---|
| Purpose | Bring the inbox up to date, so that only findings still to decide are rated |
| Accepts | The Milestone merged into its Batch Branch, and with it the Machinery Friction Inbox as it is after that merge |
| Produces | The open Friction Reports, each one a finding still to decide |
| Run by | Manager |
| Contains | none: a Step has no children |
| Done when | The Manager has read every Open and every Watching Friction Report, has closed each duplicate and each solved one with its reason, and has settled each Watching one. Last, this Pit Stop's line is written in the Pit Stop log, saying whether it is a Catch-up |
| Skills | none: the Step is reading the inbox and writing a few lines |

- **A duplicate** is closed with a line that names the report it repeats, and that report gets a line saying the friction was seen again.
- **A repeat of a declined report.** The Manager checks each new report against the ones closed as declined too. When a new report repeats one of them, the declined one is set to Open again, with a line saying the friction was seen again, and the new one is closed as its duplicate. The reason: the reopened report keeps the history of the decision.
- **Solved** means that the friction can no longer happen, because something has already changed.
- **A Watching report is settled here.** When a new Friction Report shows that the friction came back, the Watching one is closed as not fixed, and the new one says what was tried. When none does, the Watching one is closed as fixed: it is Proven by Observation.
- **Whether this is a Catch-up** is decided last, from the Pit Stop log and from the count of open Friction Reports as this Step leaves it.

### Friction Rating

| Field | Value |
|---|---|
| Purpose | Give every finding still to decide a rough measure, so that the queue can be ordered |
| Accepts | The open Friction Reports, each one a finding still to decide |
| Produces | The open Friction Reports, each with its ratings |
| Run by | Manager |
| Contains | none: a Step has no children |
| Done when | Every open Friction Report has its Impact, its Complexity and its Risk written on it |
| Skills | none: the ratings come from the report alone, by the scales above |

A report rated in an earlier Pit Stop keeps its ratings, unless the Manager sees that they no longer hold.

### Triage Card Selection

| Field | Value |
|---|---|
| Purpose | Choose what the owner sees, and settle the rest without the owner |
| Accepts | The open Friction Reports, each with its ratings |
| Produces | The Triage Cards |
| Run by | Manager |
| Contains | none: a Step has no children |
| Done when | Every open Friction Report is a Triage Card with the Manager's recommended outcome, declined with a one-line reason, or left to wait. The Triage Cards number at most the Pit Stop Triage Card Limit, or, in a Catch-up, none is left to wait. When there is no Triage Card, the Manager's records are merged into the Batch Branch |
| Skills | none: the Step orders the reports by their ratings |

- **The order.** The Manager orders the open reports: the worst Impact first, and among equals the smaller Complexity and the lower Risk first.
- **A skipped report comes back.** A report the owner skipped in an earlier Pit Stop becomes a Triage Card whatever its rating, before any other. It takes one of the places the limit allows.
- **The cards.** At most the Pit Stop Triage Card Limit of reports, taken from the top, become Triage Cards. Each carries the Manager's recommended outcome: one of the four outcomes of [Owner Decision](#owner-decision).
- **The rest the Manager decides itself.** It declines a report with a one-line reason, or leaves it in the inbox to wait. A wait the Manager decides is not a Skip and is not counted.
- **In a Catch-up** nothing is left to wait, as [Agent Quick Triage](#agent-quick-triage) says.

When there is no Triage Card, Owner Decision does not run. The Manager merges its records, and the Pit Stop goes on to [Repair](#repair), or ends when no Machinery Improvement Order is due.

## Owner Decision

| Field | Value |
|---|---|
| Purpose | Have the owner decide what changes in the Machinery, and when, one card at a time |
| Accepts | The Triage Cards |
| Produces | The Triage Cards, each decided, with a Machinery Improvement Order for each change the owner wants |
| Run by | Manager, with the owner |
| Contains | 1 Triage Card Decision, 2 Outcome Recording |
| Done when | Every Triage Card carries the owner's outcome, and the Manager's records are merged into the Batch Branch |
| Skills | none: the Steps name their skills |

This Stage runs only when there is at least one Triage Card.

The four outcomes say when, never how big. The size of the work is Repair's to plan.

| Outcome | What follows |
|---|---|
| Fix Now | A Machinery Improvement Order, due in this Pit Stop: its Repair carries it out before the next Milestone starts |
| Schedule | A Machinery Improvement Order, due in the next Pit Stop. The Friction Report does not come back as a Triage Card |
| Skip | The Friction Report stays open, its count of Skips goes up by one, and it comes back as a Triage Card in the next Pit Stop. Skip is not offered when the count has reached the Pit Stop Skip Limit, nor in a Catch-up |
| Decline | The Friction Report is closed with a one-line reason. It opens again when the friction is seen again |

### Triage Card Decision

| Field | Value |
|---|---|
| Purpose | Get the owner's decision on each card, with no more reading than the decision needs |
| Accepts | The Triage Cards |
| Produces | The Triage Cards, each with the owner's outcome |
| Run by | Manager, with the owner |
| Contains | none: a Step has no children |
| Done when | The owner has picked one outcome for every Triage Card |
| Skills | none: the Step is showing cards and recording answers |

The Manager shows the cards one at a time. Each shows what happened, its ratings, and the Manager's recommended outcome. The owner picks one of the outcomes offered for it.

### Outcome Recording

| Field | Value |
|---|---|
| Purpose | Make each decision a record that the next Manager can act on |
| Accepts | The Triage Cards, each with the owner's outcome |
| Produces | The Triage Cards, each decided, with a Machinery Improvement Order for each change the owner wants |
| Run by | Manager |
| Contains | none: a Step has no children |
| Done when | Each outcome is written on its Friction Report, with its state, its reason and its count of Skips. Each Fix Now and each Schedule has a Machinery Improvement Order as an entry in the project's backlog, which names its Friction Report, its outcome, and the Pit Stop it was made in, by the Milestone that the Pit Stop followed, as the Pit Stop log names it. The Manager's records are merged into the Batch Branch |
| Skills | none: the Step writes what was decided |

## Repair

| Field | Value |
|---|---|
| Purpose | Change the Machinery as ordered, and prove that the change changes what agents do |
| Accepts | The Machinery Improvement Orders due in this Pit Stop: those that Owner Decision made with the outcome Fix Now, and every order from an earlier Pit Stop that is not yet done |
| Produces | Those orders carried out: each one merged into the Batch Branch, and proven or watched, or left for the next Pit Stop |
| Run by | One Team lead, with the agents it starts. The Manager runs the first Step, and its own Steps in the Stages that Steps 3 and 6 use |
| Contains | 1 Repair Briefing, 2 Repair Planning, 3 Repair Milestone Building, 4 Form Check, 5 Behaviour Check, 6 Repair Milestone Closing. Steps 3 to 6 are one Round |
| Done when | Every Machinery Improvement Order due in this Pit Stop is marked done in the project's backlog, with its Friction Report Closed or Watching, or the Manager has left it for the next Pit Stop, as the [Behaviour Check](#behaviour-check) says |
| Skills | none: the Steps name their skills |
| Rounds | One Round takes one Repair Milestone through Steps 3 to 6. The Repair Milestones are taken one at a time, in their order. A Milestone whose fix is code takes the Milestone Flow in the place of those Steps, as the rules below say. The Rounds end when the last one is merged. Repair has no limit of its own |

- **When it runs.** Only when at least one Machinery Improvement Order is due. Every order not yet done is due, except those that the owner gave the outcome Schedule in this same Pit Stop. So Repair takes this Pit Stop's Fix Now orders, and every order from an earlier Pit Stop that is not yet done: one scheduled there, or one left there. Each order says which Pit Stop it was made in, so that a Manager that was not there can tell the two apart.
- **A Repair Milestone** is a Milestone that carries out Machinery Improvement Orders. Its orders take the place that the spec sections have for another Milestone.
- **It merges like any Milestone,** into the Batch Branch, so the changed Machinery is what the batch's next Milestone works by.
- **No Pit Stop follows a Repair Milestone.** Friction met during Repair is written as Friction Reports, as in any Milestone, and waits for the next Pit Stop. Friction that the Team lead meets before its first branch exists is written on that branch once it is cut.
- **A fix that is code is delivered as code.** When an order's fix is code, such as a script or a tool, the Team lead cuts it as a Milestone of its own. It takes that Milestone through the Milestone Flow from Research to Close, as written, in place of Steps 3 to 6. Its tests and its Proof Walk prove it: the Form Check and the Behaviour Check are for changes to the Machinery. In everything else it is a Repair Milestone: Repair Briefing is its brief, its orders stand where the spec sections do, no Pit Stop follows it, and its Result Recording marks its orders done, closes their Friction Reports as fixed, and, when it is the Repair's last Milestone, writes in the Pit Stop log that the Pit Stop has ended, as [Repair Milestone Closing](#repair-milestone-closing) says. Pull Request Merge allows those records too.
- **Two things hold for every Milestone of a Repair,** whichever of the two ways it goes:
  - The Team lead cuts its branch from the Batch Branch at the start of its Round, so that it holds the ones merged before it. Its first commit there gives the Milestone its entry in the project's backlog, with its orders, marked as under way.
  - Cleanup Verification lets the Team lead go, and removes its worktree, only after the last one. The one exception is [a Manager's succession](../roles/manager.md#when-its-context-runs-low) in the middle of a Repair.
- **A change to a skill is a change to the Machinery,** and goes through Repair. [The Step Template](../templates/step-template.md#changing-or-adapting-a-skill) says which changes those are.

**It uses the Milestone Flow.** A Repair Milestone goes through the Stages of the Milestone Flow above, with three of them replaced:

| Stage of the Milestone Flow | In a Repair Milestone |
|---|---|
| Brief | Does not run. Repair Briefing briefs one Team lead for every Repair Milestone |
| Research, Build | Run in Step 3, with the differences named there |
| Harden, Review | Do not run. The Form Check and the Behaviour Check take their place. The reason: a Reviewer of code cannot judge an instruction, and a test cannot prove one |
| Prove, Examine, Close | Run in Step 6, with the differences named there |

Steps 3 and 6 have no children of their own. Each hands the Repair Milestone to Stages that are described once, above, as [the Step Template](../templates/step-template.md#what-a-step-narrows) allows.

### Repair Briefing

| Field | Value |
|---|---|
| Purpose | Hand every order due to one Team lead that will own the Repair |
| Accepts | The Machinery Improvement Orders due in this Pit Stop |
| Produces | The Repair brief, held by its Team lead |
| Run by | Manager |
| Contains | none: a Step has no children |
| Done when | The Manager has started one Team lead, in a worktree of its own, with a brief that holds the role with its file, [Team lead](../roles/team-lead.md), every order due with its Friction Report, the Batch Branch, the Manager's model, and the Form Check's pass limit |
| Skills | none: the brief is written from the orders and their Friction Reports |

- **The pass limit** is named by the size of the change the orders call for, as [the Form Check](#form-check) says.
- **The cases that add to a Milestone's brief** add to the Repair brief too, where they apply, as [Milestone Briefing](#milestone-briefing) says.

### Repair Planning

| Field | Value |
|---|---|
| Purpose | Group the orders into Milestones, and decide how each order will be proven, before anything changes |
| Accepts | The Repair brief |
| Produces | The Repair Milestones, in order, each with its orders, and for each order how it will be proven |
| Run by | Team lead |
| Contains | none: a Step has no children |
| Done when | Every order due belongs to a Repair Milestone, or to a Milestone of code as Repair says. Each order has its scenario written, marked for a probe when it gets one, or is marked as Proven by Observation with its reason: its situation cannot be staged, or its failure happened in an agent busy with other work, such as an Engineer deep in a long Assignment or a Team lead in the middle of a Milestone |
| Skills | none: the Step groups the orders and writes scenarios from their evidence |

- **The Team lead alone decides the grouping.** It decides how the orders are grouped into Milestones and pull requests: one order may take several, and several may share one. Orders need not match pull requests one to one, and nobody asks the Team lead to show which pull request answers which Triage Card.
- **A scenario** is written from the order's evidence, its Friction Report, and has three parts: the situation, the brief an agent would get in it, and the behaviour expected.
- **Where the failure happened.** For each order, the Team lead asks where its failure happened: in an agent that was asked the question directly, or in one busy with other work, such as an Engineer deep in a long Assignment or a Team lead in the middle of a Milestone, with the rule far away. An order of the second kind is marked as Proven by Observation, or gets its scenario marked for a probe: one old-side run with its judge, before the full count is spent, as [the Behaviour Check](#behaviour-check) says. The reason: a scenario whose brief is only the question proves a change only for a failure of the first kind, and a failure of the second kind is hard to stage in one agent's run. For the second kind, the full count on the old side most often proves nothing.
- **A situation cannot be staged** when the failure needs more than one agent's run to show, such as a whole Milestone. Such an order is marked as Proven by Observation too.

### Repair Milestone Building

| Field | Value |
|---|---|
| Purpose | Cut one Repair Milestone into Tasks and make its changes to the Machinery |
| Accepts | One Repair Milestone |
| Produces | The Repair Milestone's Tasks, each one a commit on the Repair Milestone's branch |
| Run by | Team lead, with the Implementer. The Manager runs Task Examination |
| Contains | none: a Step has no children |
| Done when | The Repair Milestone's branch is cut from the Batch Branch, and [Research](#research) and [Build](#build) are done for it, as those Stages say, with the differences below |
| Skills | none: the Stages this Step uses name their skills |

The differences:

- **The branch and the backlog entry** come first, as [Repair](#repair) says for every Milestone of a Repair. Milestone Study finds the entry there and does not mark it again.
- **Task Test 4 reads "one principle",** as [Task Cutting](#task-cutting) says for a Task that changes the Machinery.
- **A criterion's proof** is its order's Behaviour Check, or, for a criterion about what a file says, the place in the file that says it.
- **No Task Way is picked, and Task Way Choice does not run.** The reason: the Way Signals ask about code, and no test pins an instruction. Task Examination checks the Task Tests only.
- **In Build, each Task runs Code Writing,** in which the Implementer writes the change to the Machinery, then Task Check and Commit. The Task's start is not written down, because such a Task gets no Evaluation Case.
- **In Task Check and Commit,** a criterion whose proof is a Behaviour Check is checked by reading the change against the order. The Behaviour Check itself runs once, in Step 5, on the whole Repair Milestone.

### Form Check

| Field | Value |
|---|---|
| Purpose | Make sure each change is in the right place, in a form an agent can act on |
| Accepts | The Repair Milestone's Tasks, each one a commit on the Repair Milestone's branch |
| Produces | The Repair Milestone, its form approved |
| Run by | A fresh [Reviewer](../roles/reviewer.md) for each pass, briefed by the Team lead. The Implementer fixes |
| Contains | none: a Step has no children |
| Done when | A fresh Reviewer has approved with no finding that must be fixed, or every finding still open at the pass limit is settled: by the Manager, or by the owner when the finding is a real risk to what the owner wants protected. Either way, every finding left open because its fix goes beyond the order is settled the same way. For a large change, this holds for each of its parts, as below |
| Skills | `agent-docs-review`. Without it, the Reviewer checks that each change is in the file that owns the rule, that it repeats and contradicts nothing, and that an agent that never saw the order can act on it |

- **It runs in passes,** as Review runs in Rounds. One pass is a new fresh Reviewer, briefed by [the rules for briefing a Reviewer](../roles/reviewer.md#how-a-reviewer-is-briefed), and then the Implementer's fixes of its findings. The change is reviewed against its orders and their Friction Reports. The passes end when a Reviewer approves, or at the pass limit; for a large change, for each of its parts, as below.
- **The limit.** At most the pass limit of passes, for each part of a large change. The pass limit is the one the Repair brief names, by the size of the change its orders call for: the Repair Form Check Large Change Pass Limit for a new set of files written together, or a rewrite of many existing files, and the Repair Form Check Pass Limit for a change to existing Machinery files. When the brief names none, the Repair Form Check Pass Limit holds. The reason for two limits: a new set of files, or many files rewritten at once, gives a Reviewer more to find, and takes more passes to settle. When the last pass allowed does not approve, the findings still open go to the Manager, which decides each one as [Open Findings Decision](#open-findings-decision) says.
- **Every pass counts toward the limit,** also one that reads a rework the [Behaviour Check](#behaviour-check) sent back. The reason: a change that needs pass after pass is not settling, whatever sent it back. When no pass is left for such a rework, the Manager reads it itself, as it does for a fix it sent back from Examine.
- **A large change is reviewed in parts.** A large change is one whose Repair brief names the Repair Form Check Large Change Pass Limit. Its parts are such as the Factory Core's files apart from the project's files; a large change may also be one part. Each part runs its own passes, counted toward its own pass limit, and ends approved, or with its findings still open at that limit settled. The Form Check is done when every part has ended. A fix that changes a part already ended sends that part through a pass again, counted toward its limit; when that part has no pass left, the Manager reads the fix itself, as for a rework above. The reason: a late fix in one part does not reopen the whole change, and a Reviewer does not read the whole change again in every pass.
- **The parts are named in the Form Check's first brief,** and are not changed afterwards. The reason: a split made later would start a new count, and be a way around the pass limit.
- **A fix that adds a rule is weighed against the order first.** Before a finding is fixed, the Team lead weighs a fix that would add a new rule or mechanism, rather than correct the text found wrong, against the order. When the new rule goes beyond what the order asks, the finding may be left open with that reason, even one the Reviewer says must be fixed. A narrower sentence that still adds a rule the order does not ask for is weighed the same way. The Team lead takes a finding left open to the Manager with that reason before the next pass, so that the next Reviewer receives it settled, and the Manager settles it as [Open Findings Decision](#open-findings-decision) says. The reason: such fixes open new findings pass after pass, in text the order never asked for.
- **Each fix is checked before the next pass.** The Team lead's brief asks the Implementer to check each fix against the other files that the fixed rule touches, and the Team lead reads that it was done before it starts the next pass. This holds for every Form Check. The reason: a late finding is most often in the text of the pass before's fix, or in a case that fix opened, and it is cheaper found by the author than by the next Reviewer.
- The Team lead keeps each pass's brief word for word. It is part of the evidence.

### Behaviour Check

| Field | Value |
|---|---|
| Purpose | Prove that each change changes what agents do, and not only what the files say |
| Accepts | The Repair Milestone, its form approved |
| Produces | The Repair Milestone, each of its orders proven, marked for observation, or left for the next Pit Stop with its change taken off the branch |
| Run by | Team lead, with the fresh agents it starts |
| Contains | none: a Step has no children |
| Done when | Each order is in one of three cases. It is proven: its old side is red, its new side is green, and its scenario and every ruling are committed on the Repair Milestone's branch. Or it is marked as Proven by Observation, with its reason; when the reason is its probe ruled right, its scenario, the probe's run and its ruling are committed on that branch. Or the Manager has decided, at the Behaviour Check Attempt Limit, that it is not done in this Pit Stop, and its change is off the branch |
| Skills | none: the Step starts runs and judges and reads their rulings |

- **The two sides.** The old side is the Machinery at the commit the Repair Milestone's branch was cut from. The new side is the Machinery at the branch's last commit.
- **How a side is made.** Each side is a plain copy of its commit, for example an archive of the commit, with no version-control metadata. It is not a worktree or a clone of the repository. Only the side's instructions, the spec, the Milestone Map and the code stay in each copy. Everything a Release Batch or an earlier Repair recorded about its work is removed: for example the Friction Reports, the entries in the project's backlog, the batch's briefs, Milestone Notes, decisions, evidence and review reports, the files of the Evaluation Cases Folder, Handoff Notes, and every Repair's scenarios, runs and rulings. When the scenario's situation needs a file of this kind, such as a backlog entry or a note, it is then staged in the copy, as the scenario writes it. A tool that loads instruction files from elsewhere than the side says in its mechanics file how a run still reads only its side. The reason: a run reads what it finds. Version-control metadata shows it the branch and the changed files, and a record of the failure hands it the answer, so the old side cannot fail.
- **One run.** A fresh agent is given the scenario's situation and brief and the instructions of one side, and nothing else, apart from what the tool's mechanics file adds to keep the run inside its side.
- **The judge.** For each run, a fresh agent is given only what the run did and the behaviour expected. It is not told which side the run is from, and it has not seen the change. It rules the run right or wrong.
- **Neither is a role of the factory,** and neither has a role file. A run's brief is the scenario's brief and nothing more, apart from what the tool's mechanics file adds to keep the run inside its side, so that the agent acts as the role the scenario puts it in. A judge's brief is the two things it is given and the question.
- **What a scenario tests.** A scenario whose brief is only the question tests whether the rule can be found, not whether an agent busy with other work follows it. This is why [Repair Planning](#repair-planning) asks where each order's failure happened.
- **The count.** Each side is run the Behaviour Check Runs Per Side times, unless the order's probe is ruled right, as below. The reason: agent runs vary, so one run cannot tell a real change from chance. The runs are worth their cost because the Machinery is used again in every Milestone and every project, so a change that does not work is paid for many times.
- **The probe.** When Repair Planning marked an order's scenario for a probe, its old side runs once, with its judge, before any other run of the order. A probe ruled wrong shows that the scenario stages the failure: the check goes on with the full count, and the probe counts as one of the old side's runs. A probe ruled right means the order is Proven by Observation: its new side does not run, and the probe's run and its ruling are kept as its record. The reason: for an order whose failure happened in an agent busy with other work, a probe ruled right is the expected result, and the full count would most often only confirm it.
- **Green and red.** The new side is green when every one of its runs is ruled right. The old side is red when at least one of its runs is ruled wrong.
- **The old side may run early,** its probe included, as soon as the Repair Milestone's branch is cut, because the old side does not change after that.
- **Text changed after this Step.** A change to a file that a scenario reads sends that change through the Form Check and this Step again.

| The check shows | What happens next |
|---|---|
| Old side red, new side green | The order is proven |
| New side not green | The change does not do what was ordered. It is reworked as in Step 3, the Form Check reads what changed, and this Step runs again |
| Probe ruled right | The order is Proven by Observation, as the probe says |
| Old side not red, after the full count | The scenario does not stage the failure. The Team lead rewrites it, and this Step runs again |

**The limit.** One order takes at most the Behaviour Check Attempt Limit of runs of this Step. When the last one allowed does not prove the order, the Team lead takes it to the Manager, with the rulings. The Manager decides: the order gets more attempts, or it is Proven by Observation, or it is not done in this Pit Stop. An order whose probe is ruled right is not taken to the Manager, as the probe above says. The reason for the limit: a change that does not turn green after rework is most often the wrong change, and that is not the Team lead's to settle alone.

- **An order not done in this Pit Stop** stays due, and the next Pit Stop's Repair takes it again. Its change is taken off the Repair Milestone's branch before Step 6, by a commit that reverts it, and its Friction Report stays Ordered. The reason: a change that is not proven is not merged, because the next Milestone would work by it. The order's scenario and rulings stay on the branch, so that the next Repair starts from them. A Repair Milestone that is left with no change to the Machinery still goes through Step 6: its branch holds those records and any Friction Reports, and they are merged.
- **An order that is Proven by Observation** has its Friction Report set to Watching in Result Recording, so that it is Watching once the Repair Milestone is merged. The next Pit Stop's [Inbox Reading](#inbox-reading) settles it.

### Repair Milestone Closing

| Field | Value |
|---|---|
| Purpose | Prove, examine and merge the Repair Milestone as any Milestone is |
| Accepts | The Repair Milestone, each of its orders proven, marked for observation, or left for the next Pit Stop with its change taken off the branch |
| Produces | The Repair Milestone merged into the Batch Branch |
| Run by | Team lead, with the Manager |
| Contains | none: a Step has no children |
| Done when | [Prove](#prove), [Examine](#examine) and [Close](#close) are done for the Repair Milestone, as those Stages say, with the differences below |
| Skills | none: the Stages this Step uses name their skills |

The differences:

- **There is no Proof Walk.** Full Verification runs every check the project has, without one.
- **The evidence** holds, in the place of the Proof Walk and the Review: each Form Check pass, with its brief word for word, its verdict and its count of findings, and, for a large change, its part; and for each order, its scenario and its rulings, or its Proven by Observation mark with the reason, and, when that reason is its probe ruled right, its scenario, the probe's run and its ruling.
- **In Diff Reading,** the Manager compares the diff with the orders and their Friction Reports, in place of the spec sections and the answers to the Way Signals.
- **In Evidence Testing,** the Manager reads the rulings against the scenario, and may start a run again, in place of rerunning the Proof Walk.
- **Evaluation Case Recording** writes one case for each order whose Behaviour Check ran, of its scenario, in place of one for each Task, as [Factory evaluation](../factory-evaluation.md#scenarios-of-a-behaviour-check) says. When no Behaviour Check ran it writes none. Pull Request Merge checks for those files in place of one for each Task.
- **Result Recording** also marks done each order that this Repair Milestone finishes, and sets its Friction Report to Closed, as fixed, or to Watching. It marks done only the Tasks whose change is still on the branch: a Task whose change was taken off stays open with its order. For the Repair's last Milestone it also writes in the Pit Stop log that the Pit Stop has ended. Pull Request Merge allows those records in the commits made after the approval.
- **Cleanup Verification** lets the Team lead go only after the last Milestone of the Repair, with the one exception [Repair](#repair) names.
- **A fix the Manager sends back** from Examine goes through the Form Check again, and through the Behaviour Check when a scenario reads the file it changes, in place of a new Round of Review. Those passes and runs count toward their limits. When none is left, the Manager checks the fix itself.
- **The milestone report** shows no pictures.
