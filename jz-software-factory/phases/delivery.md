# Delivery

> **Not in force.** The JZ Software Factory is being written beside [the Company protocol](../../docs/company-protocol/README.md). Until [the Switch](../README.md#the-switch), agents work by the Company protocol and nothing in this file is a rule.

| Field | Value |
|---|---|
| Purpose | Turn one Milestone into merged work whose proof the Manager can judge without trusting anyone's word |
| Accepts | One Milestone from the Milestone Map |
| Produces | That Milestone merged, with its milestone report |
| Run by | A [Team lead](../roles/team-lead.md) for each Milestone, with the agents it starts. The [Manager](../roles/manager.md) oversees: it runs Brief and Examine, and its Steps in Research, Review and Close |
| Contains | 1 Brief, 2 Research, 3 Build, 4 Harden, 5 Review, 6 Prove, 7 Examine, 8 Close |
| Done when | The Milestone's pull request is merged into its Batch Branch, the cleanup is verified, and the milestone report is sent. The Manager approves the merge |
| Skills | none: the Steps name their skills |

The eight Stages are the Milestone Flow. Delivery runs it once for each Milestone of the Milestone Map.

```mermaid
flowchart LR
    Brief["1 Brief"] --> Research["2 Research"]
    Research --> Build["3 Build, once for each Task"]
    Build --> Harden["4 Harden"]
    Harden --> Review["○ 5 Review, in Rounds"]
    Review --> Prove["6 Prove"]
    Prove --> Examine["7 Examine"]
    Examine --> Close["8 Close"]
```

Legend: ● the owner is always needed in this Stage. ○ the owner is needed only on some paths. No dot: the owner takes no part.

Three rules hold in every Stage:

- **A report is a claim.** Whoever receives a report checks the work behind it: the Team lead reads each diff and each test output itself, and the Manager examines the pull request and reruns its proof. The reason: an agent that reports its own work cannot see what it missed.
- **The Milestone lives on the Batch Branch.** The Milestone's branch is cut from its Release Batch's Batch Branch, and its pull request merges back into the Batch Branch, never into the main branch. The reason: the main branch holds released work only, so one Release Batch can be released while another is still in Delivery.
- **A spec that is wrong stops the work it touches.** When the Team lead finds the spec wrong, or missing a decision the Milestone needs, it tells the Manager, and the Manager sends a Spec Correction to the Work Request Pool. Planning's description says how a Spec Correction is taken through Planning. The Tasks that need the answer wait until the corrected spec is approved, and then go on from the Step they stopped at. A Task that the answer cannot change goes on meanwhile. A change that would add scope is not a Spec Correction: it is a Work Request of another kind, and the Milestone does not wait for it.

> **Pit Stop: not written yet.** A [Pit Stop](../GLOSSARY.md#delivery) follows each Milestone Flow, after Close. Together they are one Delivery Cycle. The Pit Stop's Stages are not described in the factory yet. Until they are, this file ends at Close. Two things wait for that description: where friction met during a Milestone is written down, and the Owner Needed Marker of this Phase, which is read again from the Pit Stop's Stages once they exist.

## Tunable values

| Name | Value | Meaning |
|---|---|---|
| Milestone Task Limit | 8 | The most Tasks one Milestone may be cut into. There is no least number |
| Task Criteria Limit | 5 | The most acceptance criteria one Task may have |
| Task File Limit | 8 | The most files one Task may change, not counting test files |
| Referee Round Limit | 3 | The most Referee Rounds one Task may take before its open failures go to the Team lead |
| Review Round Limit | 3 | The most Rounds of Review before the findings still open go to the Manager |
| Milestone Report Picture Limit | 6 | The most pictures from the Proof Walk in one milestone report |
| Factory Default Task Way | Contract First | The Task Way the factory gives a project to write as its Default Task Way, when the project has no reason to choose another. One of the three Task Ways |

## Brief

| Field | Value |
|---|---|
| Purpose | Hand one Milestone to the Team lead that will own it |
| Accepts | One Milestone from the Milestone Map |
| Produces | The Milestone's brief, held by its Team lead |
| Run by | Manager |
| Contains | 1 Check the Milestone can start, 2 Brief the Team lead |
| Done when | A Team lead holds the brief and works on the Milestone's branch |
| Skills | none: the Steps name their skills |

### Check the Milestone can start

| Field | Value |
|---|---|
| Purpose | Keep a Milestone from starting on work that is not there yet |
| Accepts | One Milestone from the Milestone Map |
| Produces | The Milestone, confirmed ready to start |
| Run by | Manager |
| Contains | none: a Step has no children |
| Done when | Every Milestone this one depends on is merged into the Batch Branch |
| Skills | none: the check reads the Milestone Map and the Batch Branch |

A Milestone that fails this check does not start. The Manager takes up the next Milestone of the Milestone Map that passes it, or waits.

### Brief the Team lead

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
- Any limit the Manager sets for this Milestone.

## Research

| Field | Value |
|---|---|
| Purpose | Understand the Milestone before anything is built, and cut it into Tasks while that understanding is fresh |
| Accepts | The Milestone's brief |
| Produces | The Milestone's Tasks, examined by the Manager |
| Run by | Team lead. The Manager runs the last Step |
| Contains | 1 Study the Milestone, 2 Cut the Tasks, 3 Pick each Task's Task Way, 4 Examine the Tasks |
| Done when | The Manager has approved the Tasks |
| Skills | none: the Steps name their skills |

Tasks are cut here and not in Decomposition. The reason: Tasks cut long before they are built go stale as earlier Milestones change the code, and they would be cut without what the Team lead learns in this Stage.

### Study the Milestone

| Field | Value |
|---|---|
| Purpose | Build the context that the Team lead will hand to each Engineer |
| Accepts | The Milestone's brief |
| Produces | The Milestone Notes, in their first form |
| Run by | Team lead, with [Scouts](../roles/scout.md) when it needs them |
| Contains | none: a Step has no children |
| Done when | The Team lead has read every spec section of the Milestone and the code each one touches, and the Milestone Notes hold the traps it found and how the work will be proven |
| Skills | none: the Step is reading the spec and the code |

[The Team lead's file](../roles/team-lead.md#milestone-notes) says what the Milestone Notes hold.

### Cut the Tasks

| Field | Value |
|---|---|
| Purpose | Cut the Milestone into pieces that one Engineer can finish and prove alone |
| Accepts | The Milestone's brief and the Milestone Notes |
| Produces | The Milestone's Tasks, in the order they will be built |
| Run by | Team lead |
| Contains | none: a Step has no children |
| Done when | Every acceptance criterion of the Milestone belongs to a Task, every Task passes the five Task Tests, and the Tasks number at most the Milestone Task Limit |
| Skills | `planning-and-task-breakdown`. Without it, the Team lead lists what depends on what, then cuts Tasks until each passes the Task Tests |

The Tasks are recorded under the Milestone's entry in the Milestone Map.

The Task Tests, run on every Task. A Task that fails one is split, or merged with another:

1. **One outcome.** The title names one change someone could observe. An "and" in the title means two Tasks.
2. **Few criteria.** The Task has at most the Task Criteria Limit of acceptance criteria, and each one can be tested.
3. **Each criterion names its proof.** The proof is the test or the command that shows the criterion holds.
4. **Small footprint.** The Task changes at most the Task File Limit of files, inside one area of the code. For a Task that changes the Machinery, this test reads "one principle" in place of the file count, because one change to an instruction can rightly touch many files.
5. **Stands alone.** Once the Task is merged, the build and the tests stay green without waiting for another Task.

Two more rules for cutting:

- **A Task has a lower bound.** A Task changes something someone could check. Adding a type or renaming a helper is part of a Task, not a Task. The reason: every Task costs a full brief and a check.
- **A Milestone that does not fit goes up.** When the Milestone cannot be cut within the Milestone Task Limit, the Team lead tells the Manager before Build starts. It does not cut larger Tasks to fit.

A Task is not sized by time or by tokens. An agent cannot check a time estimate, and token counts change with the model.

### Pick each Task's Task Way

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

### Examine the Tasks

| Field | Value |
|---|---|
| Purpose | Catch a wrong cut before anything is built on it |
| Accepts | The Milestone's Tasks, each with its Task Way and its answers to the Way Signals |
| Produces | The Milestone's Tasks, examined by the Manager |
| Run by | Manager |
| Contains | none: a Step has no children |
| Done when | The Manager has checked each Task against the Task Tests and each answer to the Way Signals against the Task, and approves. What does not hold goes back to the Team lead, which cuts again or picks again |
| Skills | none: the Step is checking the Tasks against the rules above |

This Step runs again later for any Task that is cut again or whose criteria change: after a Spec Correction, after a Contract Side verdict on a Task worked Test First, or when the Team lead cuts it again at the Referee Round Limit. Such a Task is not built further until the Manager has approved it again.

## Build

| Field | Value |
|---|---|
| Purpose | Build each Task and prove it, by the Task Way picked for it |
| Accepts | The Milestone's Tasks, examined by the Manager |
| Produces | The Milestone's Tasks, each one a commit on the Milestone's branch with its tests green |
| Run by | Team lead, with the Implementer, the Tester and the Referee |
| Contains | 1 Write the Task Contract, 2 Examine the Task Contract, 3a Write the tests without seeing the code, 3b Write the code, 4 Referee the code and the tests, 5 Write the tests after the code, 6 Check and commit the Task. A Task runs only the Steps of its Task Way, as the table below says |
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
- **The Implementer never sees the tests. The Tester never sees the code the Implementer writes for the Task.** Each works in its own worktree, which starts from the Milestone's branch as it is when the Task starts.
- **The reason:** tests written beside the code confirm the code. Tests written from the contract alone check the contract.

In Build then Test there is no Tester and no Referee. The Implementer writes its own tests.

### Write the Task Contract

| Field | Value |
|---|---|
| Purpose | Fix the Task's interface before anyone builds or tests against it |
| Accepts | One Task and the context the Team lead hands on |
| Produces | The Task Contract, as a draft |
| Run by | [Implementer](../roles/implementer.md) |
| Contains | none: a Step has no children |
| Done when | The contract states the Task's inputs, its outputs, its errors and the interface it touches, with the names and shapes a caller will use |
| Skills | none: the contract is written from the Task's criteria and the spec |

This is one Assignment. It writes the contract and no code.

### Examine the Task Contract

| Field | Value |
|---|---|
| Purpose | Catch an interface mistake while it costs one page to fix |
| Accepts | The Task Contract, as a draft |
| Produces | The Task Contract, approved by the Team lead |
| Run by | Team lead |
| Contains | none: a Step has no children |
| Done when | Every criterion of the Task can be traced to a clause of the contract, every clause gives the names and shapes a caller will use, and the Team lead approves. A contract that does not hold goes back to Step 1 |
| Skills | none: the Step is reading the contract against the criteria |

### Write the tests without seeing the code

| Field | Value |
|---|---|
| Purpose | Get tests that check the contract and not the code |
| Accepts | The Task Contract, approved by the Team lead, and the context the Team lead hands on |
| Produces | The Task's tests |
| Run by | [Tester](../roles/tester.md) |
| Contains | none: a Step has no children |
| Done when | Every clause of the contract has a test, and each test fails in the Tester's worktree, where the Task's code does not exist |
| Skills | `test-driven-development`. Without it, the Tester writes one failing test for each clause and confirms that it fails for want of the code |

### Write the code

| Field | Value |
|---|---|
| Purpose | Build what the Task asks for |
| Accepts | The Task Contract, approved by the Team lead, and the context the Team lead hands on. In Build then Test, the Task's criteria take the contract's place |
| Produces | The Task's code |
| Run by | [Implementer](../roles/implementer.md) |
| Contains | none: a Step has no children |
| Done when | The code covers every clause of the contract, and the project's static checks pass |
| Skills | `incremental-implementation`. Without it, the Implementer builds the Task in small pieces and runs the static checks after each |

### Referee the code and the tests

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
- **The limit.** A Task takes at most the Referee Round Limit of Referee Rounds. When the last one allowed is not green, no further Referee Round starts. The open failures go to the Team lead, which reads them itself and decides what changes: the contract, the cut of the Task, or an Engineer's brief. A Task that is cut again goes to the Manager first, as [Examine the Tasks](#examine-the-tasks) says. The Task then runs its Task Way again from the Step that the decision changed, with its count of Referee Rounds started anew. The reason for the limit: a Task that does not settle has a fault that neither Engineer can see from its side.

### Write the tests after the code

| Field | Value |
|---|---|
| Purpose | Pin the behaviour of code that could not usefully be tested before it existed |
| Accepts | The Task's code |
| Produces | The Task's code with its tests |
| Run by | Implementer |
| Contains | none: a Step has no children |
| Done when | Every criterion that a test can check has a test, the tests pass, and the code is fixed wherever a test showed it wrong |
| Skills | none: the tests are written from the Task's criteria |

The Implementer may run this Step and Step 3b in one Assignment.

### Check and commit the Task

| Field | Value |
|---|---|
| Purpose | Turn the Engineers' reports into a proven Task on the Milestone's branch |
| Accepts | The Referee Verdict, when it is green. In Build then Test, the Task's code with its tests |
| Produces | The Task as one commit on the Milestone's branch, with its tests green |
| Run by | Team lead |
| Contains | none: a Step has no children |
| Done when | The Team lead has read the diff and the test output itself, the proof of every criterion of the Task has run green, the Task is one commit on the Milestone's branch, and the Milestone Notes are current |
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
| Contains | 1 Find the edge cases, 2 Do the Proof Walk, 3 Fix what Harden found, 4 Tidy the Milestone |
| Done when | The tests and the Proof Walk are green on the tidied code |
| Skills | none: the Steps name their skills |

From this Stage on, the Engineers work on the Milestone's branch, one at a time. The Team lead checks each Engineer's change before the next Step starts, and the change is then a commit on the Milestone's branch.

### Find the edge cases

| Field | Value |
|---|---|
| Purpose | Find the behaviour that no test pins yet, now that the code exists |
| Accepts | The Milestone's Tasks, each one a commit on the Milestone's branch |
| Produces | The Milestone's branch with its edge-case tests, each failing case listed |
| Run by | [Edge-case Tester](../roles/edge-case-tester.md) |
| Contains | none: a Step has no children |
| Done when | Every edge case that the project's Rigor Level puts in scope has a test or is listed as failing, and every edge case left out on purpose is named with the reason |
| Skills | none: the Step probes the code and writes the missing tests |

### Do the Proof Walk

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
- **Where it is kept.** The script and its text output are committed. Pictures and short videos are attached to the pull request, outside the repository. The data is synthetic, and no picture shows a secret.

### Fix what Harden found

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

### Tidy the Milestone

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
| Contains | 1 Brief a fresh Reviewer, 2 Review the Milestone, 3 Fix the findings, 4 Settle the findings still open. Steps 1 to 3 are one Round. Step 4 runs only when the last Round allowed did not approve |
| Done when | A Round's Reviewer approves with no finding that must be fixed, or the Manager has settled every finding still open |
| Skills | none: the Steps name their skills |
| Rounds | One Round is one fresh Reviewer's review and the fixes that follow it. The Rounds end when a Reviewer approves. At most the Review Round Limit |

### Brief a fresh Reviewer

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

### Review the Milestone

| Field | Value |
|---|---|
| Purpose | Find what is wrong with the Milestone before it is merged |
| Accepts | The Reviewer's brief |
| Produces | The Reviewer's report: a verdict, and each finding marked as one that must be fixed or as optional |
| Run by | Reviewer |
| Contains | none: a Step has no children |
| Done when | The Reviewer has read the whole change against the Milestone's spec sections and criteria, and has reported its verdict and its findings |
| Skills | `code-review-and-quality`. Without it, the Reviewer reads the whole change for correctness, for what the tests do not cover, and for fit with the code around it |

### Fix the findings

| Field | Value |
|---|---|
| Purpose | Close what the Reviewer found |
| Accepts | The Reviewer's report |
| Produces | The Milestone's branch with the findings fixed |
| Run by | Implementer, briefed by the Team lead |
| Contains | none: a Step has no children |
| Done when | Every finding that must be fixed has a fix and a test that would have caught it, and the tests and the Proof Walk are green |
| Skills | none: each fix is written from its finding |

- This Step runs when the Reviewer did not approve. The last Round allowed is the exception: its findings go to Step 4 as they are.
- The Team lead takes an optional finding when it is cheap and clearly right. One taken after an approval is fixed in this Step too, and the evidence names it, so that the Manager checks it in Examine.
- When the Team lead believes a finding is wrong, it checks the finding by experiment and keeps the result as evidence. It does not argue with the finding in the next brief.

### Settle the findings still open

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
| Contains | 1 Run the full verification, 2 Write the evidence, 3 Open the pull request |
| Done when | The pull request is open against the Batch Branch, and the Manager has been told |
| Skills | none: the Steps name their skills |

### Run the full verification

| Field | Value |
|---|---|
| Purpose | Prove the code as it now is, after every fix |
| Accepts | The Milestone, reviewed |
| Produces | The result of every check, run on the final code |
| Run by | Team lead |
| Contains | none: a Step has no children |
| Done when | The Team lead has itself run every check the project has and the Proof Walk on the last commit, and all are green |
| Skills | none: the Step runs commands and reads their output |

### Write the evidence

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
- **The Review:** each Round's brief word for word, its verdict and its count of findings.
- **Each Task's Task Way** and its count of Referee Rounds.
- **A cost line for each Assignment:** its tokens, its tool calls, its duration and the size of its brief, as far as the tool reports them.
- **What a test cannot show,** such as a check done by hand, with what was seen.
- **The decisions the Team lead took,** each with its reason.
- **What is still open:** what is not done, not proven or put off, and where it goes.

The evidence is the Team lead's report on the Milestone. It is never left out. When a piece of work needs no proof, the evidence says so and says why.

### Open the pull request

| Field | Value |
|---|---|
| Purpose | Put the Milestone and its evidence where the Manager examines them |
| Accepts | The milestone evidence |
| Produces | The Milestone's pull request, with its milestone evidence |
| Run by | Team lead |
| Contains | none: a Step has no children |
| Done when | The Team lead has read the whole diff for anything secret or private and found none, the pull request is open against the Batch Branch with the evidence as its description and the Proof Walk's pictures attached, and the Manager has been told |
| Skills | none: the Step is a push and a pull request |

## Examine

| Field | Value |
|---|---|
| Purpose | Decide, as a skeptic, whether the proof shows that the work functions |
| Accepts | The Milestone's pull request, with its milestone evidence |
| Produces | The pull request, approved by the Manager |
| Run by | Manager |
| Contains | 1a Read the diff against the evidence, 1b Test the evidence, 2 Approve or send back |
| Done when | The Manager has approved the pull request |
| Skills | none: the Steps name their skills |

The Manager examines. It does not review: only the independent Reviewer reviews.

### Read the diff against the evidence

| Field | Value |
|---|---|
| Purpose | Find what the evidence claims that the diff does not hold, and what the diff holds that the evidence leaves out |
| Accepts | The Milestone's pull request, with its milestone evidence |
| Produces | The Manager's list of what does not match |
| Run by | Manager |
| Contains | none: a Step has no children |
| Done when | The Manager has read the whole diff and compared it with the evidence, the Milestone's spec sections and each Task's answers to the Way Signals |
| Skills | none: the Step is reading |

### Test the evidence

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

### Approve or send back

| Field | Value |
|---|---|
| Purpose | End the examination with a decision the Team lead can act on |
| Accepts | The Manager's list of what does not match, and its list of proofs that do not hold |
| Produces | The pull request, approved by the Manager |
| Run by | Manager |
| Contains | none: a Step has no children |
| Done when | Both lists are empty, and the Manager has approved and given the Team lead its summary of what was delivered |
| Skills | none: the Step is a decision |

What does not hold goes back to the same Team lead, as a message. The Team lead has it fixed on the same branch, runs [Prove](#prove) again, and the Manager examines again. A fix that changes what the code does also goes through a new Round of [Review](#review) first. That Round counts toward the Review Round Limit. When no Round is left, the Manager checks the fix itself, as it does after [Settle the findings still open](#settle-the-findings-still-open).

A criterion that the evidence itself lists as not proven is not a mismatch. The Manager decides whether the Milestone can be merged without that proof, and the milestone report tells the owner.

## Close

| Field | Value |
|---|---|
| Purpose | Merge the Milestone, leave nothing behind, and tell the owner |
| Accepts | The pull request, approved by the Manager |
| Produces | The Milestone merged into its Batch Branch, with its milestone report |
| Run by | Manager, with the Team lead |
| Contains | 1 Record the result, 2 Merge the pull request, 3 Clean up, 4 Verify the cleanup, 5 Send the milestone report |
| Done when | The pull request is merged, the cleanup is verified, and the milestone report is sent |
| Skills | none: the Steps name their skills |

### Record the result

| Field | Value |
|---|---|
| Purpose | Make the Milestone's record say what was delivered, in the same change that delivers it |
| Accepts | The pull request, approved by the Manager |
| Produces | The pull request, with the Milestone and its Tasks marked done |
| Run by | Team lead |
| Contains | none: a Step has no children |
| Done when | The last commit on the branch marks the Milestone and its Tasks done in the Milestone's entry in the Milestone Map, ticks the criteria the Manager confirmed, and records the Manager's summary |
| Skills | none: the Step is one commit |

The Team lead never marks the Milestone done before the Manager approves.

### Merge the pull request

| Field | Value |
|---|---|
| Purpose | Put the Milestone on its Batch Branch |
| Accepts | The pull request, with the Milestone and its Tasks marked done |
| Produces | The Milestone merged into its Batch Branch |
| Run by | Manager |
| Contains | none: a Step has no children |
| Done when | The Manager has seen that the last commit changes only the Milestone's entry in the Milestone Map, the pull request is merged into the Batch Branch, the Milestone's remote branch is deleted, and the Team lead has been told |
| Skills | none: the Step is a merge |

The Team lead never merges its own pull request.

### Clean up

| Field | Value |
|---|---|
| Purpose | Leave nothing of the Milestone's work lying on the machine |
| Accepts | The Milestone merged into its Batch Branch |
| Produces | The cleanup, confirmed by the Team lead |
| Run by | Team lead |
| Contains | none: a Step has no children |
| Done when | The Team lead has removed the worktrees, the local branches and the test leftovers that it and its agents created, and has told the Manager so |
| Skills | none: the Step removes what the Milestone created |

### Verify the cleanup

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

### Send the milestone report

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
