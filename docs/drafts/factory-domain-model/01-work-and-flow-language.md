# Factory domain model, Round 1: the language of the work and the flow

Written on 11 December 2026 by the Factory domain model session, a child of the consolidation session ([its record](../factory-design-consolidation-2026-12-10.md), decision C4).
It models the design in [the JZ Factory book](../jz-factory-book/README.md) (decisions D1 to D64).
It adds no design. Where the book does not decide, it says so and gives options (the findings of kind c).
Nothing here enters the book until the consolidation session has reviewed it.

The diagram: [01-work-and-flow.d2](01-work-and-flow.d2).

## Contents

1. [The picture in five lines](#1-the-picture-in-five-lines)
2. [The inventory](#2-the-inventory)
3. [The cards](#3-the-cards)
4. [The relations](#4-the-relations)
5. [The findings](#5-the-findings)
6. [DDD notes](#6-ddd-notes)
7. [Questions this round could not settle](#7-questions-this-round-could-not-settle)

## 1. The picture in five lines

- **The work tree** says *what* is built: Project → Release Batch → Milestone → Task. Each of these has a name that lasts: `batch/skeleton`, `m/2`, Task 3.
- **The flow tree** says *how* work is done: Phase → Stage → Step. These are definitions in the Playbook, written once and used by every project.
- **They cross in a Step instance:** one Step of the flow, done once, on one item of the work. "Refereeing, Round 2, on Task 3 of Milestone M2" is one Step instance.
- **Each Phase works on a different level of the work tree:** Discovery and Planning on the Project, Delivery on one Milestone (its Build Stage on one Task), Release on one Release Batch.
- **Everything else hangs off a Step instance:** its state, its Outcome, its Round and attempt, its work records, its findings, its report, the decisions taken in it.

The book's blur comes mostly from mixing these levels in one list ("the units of work: Phase, Milestone, Task, Step"), and from using one word for a definition and for one run of it ("Delivery", "the Release").

## 2. The inventory

Where each concept is defined and used. "Ch." is a chapter of the book; "G" the book's glossary; "FF" the factory in force today (`jz-software-factory/`), named only where the term comes from there or drifted.
The tree: **W** work, **F** flow, **X** the crossing (one occurrence), **R** a record or a decision that hangs off a Step instance.

| # | Concept | Defined in | Used in | Decisions | Tree |
|---|---|---|---|---|---|
| 1 | Project | Nowhere as a term (see A3); ch. 4, 8 | ch. 4, 5, 8, 12, 16 (active, finished, `project.yaml`) | D44, D51, D62 | W |
| 2 | Release Batch | G (kept); ch. 1 | ch. 4, 6, 11, 13, 16, 17 | D44, D52, D56; FF | W |
| 3 | Walking skeleton | G | ch. 8, 11, 16 | D56 | W |
| 4 | Milestone | G (kept); ch. 1 | ch. 4, 6, 15 | D27, D38, D44 | W |
| 5 | Fix Milestone | G | ch. 8, 9, 11, 16 | D56 | W |
| 6 | Task | G (kept); ch. 1 | ch. 15 | D40 | W |
| 7 | Task Way, Contract First | G (kept); ch. 15 | ch. 9 (Later list) | D40; FF | W |
| 8 | Task rules | G; ch. 15 | ch. 15 (Task Examination) | D20 | W |
| 9 | Work Request | G (kept) | ch. 9, 13 (Later) | D15; FF | W |
| 10 | Assignment | FF only | Not in the book (see C1) | FF | (W/X) |
| 11 | Product Brief, Approved Spec | G; ch. 8, 16 | ch. 11, 16 | D6 | W (artefacts) |
| 12 | Milestone Map | G (kept) | ch. 8, 11, 16 | D22 | W (artefact) |
| 13 | Branches: `plan`, `batch/<name>`, `m/<id>` | ch. 6; G (Batch's branch) | ch. 4, 15, 16 | D38, D40, D53, D59 | W |
| 14 | Playbook | G; ch. 10, 14 | ch. 6, 12 | D52, D58, D64 | F |
| 15 | Phase | G; ch. 11 | everywhere | D15, D22 | F |
| 16 | Stage | G; ch. 15, 16 | ch. 12 | D20, D22 | F |
| 17 | Step | G (kept); ch. 1, 5 | everywhere | D20, D58 | F |
| 18 | Agent Step, Machine Step (and owner Steps) | G; ch. 15; ch. 16 (👤) | ch. 6, 12, 16 | D20 | F |
| 19 | Step instance | G; ch. 12 | ch. 5, 6 | D58, D59 | X |
| 20 | Attempt | ch. 12 | ch. 5, 12 | D37 | X |
| 21 | Round (and Round limit) | G; ch. 12, 15 | ch. 8, 16 | D58 | X |
| 22 | Loop | Nowhere (see A8) | ch. 12, 15; D58 | D58 | X |
| 23 | Outcome | G; ch. 12 | ch. 6, 15 | D58 | X |
| 24 | Step state, waiting reason | ch. 12 | ch. 5, 6, 17 | D37, D50, D58 | X |
| 25 | Roll-up | ch. 12 | ch. 17 (Run map, Pulse) | none | X |
| 26 | Run | Nowhere (see A4) | ch. 5, 11, 12, 17 | none | X |
| 27 | The failure ladder | ch. 12 | ch. 15 | D37, D58 | X |
| 28 | Stuck | G; ch. 12 | ch. 17 | D37 | X |
| 29 | Work record, runtime event | G; ch. 5 | ch. 6, 12 | D3, D30, D40 | R |
| 30 | Engineer report | ch. 12 | ch. 4 | D58 | R |
| 31 | Finding record | G; ch. 15 | ch. 6, 16 | D21 | R |
| 32 | Decision record, decision log | G | ch. 12, 13 | none | R |
| 33 | Examination | G; ch. 15 | ch. 12, 16 | D20, D58 | F (a kind of Step) |
| 34 | Escalation | G; ch. 12 | ch. 6 | D58 | R |
| 35 | Blocker Decision | G; ch. 8 | ch. 6, 11, 12, 17 | D37 | R |
| 36 | Product Question | G; ch. 8 | ch. 5, 6, 17 | D42 | R |
| 37 | Open Findings Decision | G; ch. 12 | ch. 15, 16 | D58 | R |
| 38 | Owner fix request | G; ch. 16 | ch. 8, 11, 17 | D56 | R |
| 39 | Repair | FF only (a Stage of the Pit Stop) | ch. 11 (retired); ch. 12, 17 ("the repair", another sense) | D15 | (retired) |

39 concepts.

## 3. The cards

Each card: what it **is**, what it **is not**, what it is most often **confused with**, one **example**, where it **comes from**, and its **tree**.
The examples use Finish Line, the small version 1 app (D12).

### The work tree

#### 1. Project · W

- **Is:** one product the factory builds, from `jzf init` to finished. The root of the work tree.
- **Is not:** the product's repository (the Project *has* one), nor a run (see 26).
- **Confused with:** Release Batch. A Project has one Product Brief and one Approved Spec; a Release Batch is one part of that spec taken live together.
- **Example:** `finish-line`, with `.factory/project.yaml` naming its golden path and its Init answers.
- **From:** D51 (one active project), D44 (one control container per project), D62 (`project.yaml`).

#### 2. Release Batch · W

- **Is:** the part of the Approved Spec taken to a live version together. Planning's Slicing cuts the spec into batches.
- **Is not:** a set of Work Requests picked by the owner. That was its meaning in the first factory (see B2).
- **Confused with:** Release. The batch is the work; the Release is the Phase that takes it live, and may run more than once for one batch.
- **Example:** Finish Line's batch `skeleton` (sign in with GitHub, list repositories, deployed), branch `batch/skeleton`, then a second batch with the rest.
- **From:** D44, D52 (its pins), D56; ch. 11, 16.

#### 3. Walking skeleton · W

- **Is:** the first Release Batch of every project: the thinnest version that deploys end to end.
- **Is not:** a prototype that is thrown away. It is released and built on.
- **Confused with:** the tracer bullet (slice 0 of the Shipyard), which is a thin path through the factory's own infrastructure.
- **Example:** Finish Line's `skeleton` batch. After its Release, Next Batch waits up to 24 hours for Looks good or Something's wrong.
- **From:** D56; "settled without a number" (the walking skeleton comes first).

#### 4. Milestone · W

- **Is:** a slice of a Release Batch with one branch (`m/<id>`), one pull request into the batch's branch, one Team lead and one work container.
- **Is not:** a Backlog.md Milestone. The Shipyard uses Backlog.md Milestones for the factory's own build (D36): same word, another meaning.
- **Confused with:** Delivery. Delivery is the Phase; one run of it delivers one Milestone.
- **Example:** Finish Line's M2: three Tasks, about 28 Step instances, merged into `batch/skeleton` by Merge and Cleanup.
- **From:** D27, D38, D44; ch. 4, 15.

#### 5. Fix Milestone · W

- **Is:** a Milestone the Manager opens in a batch after its Release fails, or from an owner fix request. The Release then runs again from Readiness (roll forward).
- **Is not:** a new kind of thing. It is an ordinary Milestone with a different cause, and runs the same Delivery.
- **Confused with:** a Blocker Decision. A fix request that changes the product becomes a Blocker, not a fix Milestone.
- **Example:** the smoke Proof Walk fails on the live sign-in; the Manager opens M4 in `skeleton`, Delivery runs it, the Release runs again.
- **From:** D56; ch. 16.

#### 6. Task · W

- **Is:** a piece of a Milestone small enough to be built and proven on its own, by the one Task Way.
- **Is not:** something one Engineer does alone, despite the definition's words (see B1). Contract First puts an Implementer, a Tester and a Referee on every Task.
- **Confused with:** Step. A Task is work (what); a Step is flow (how). Five Steps run on each Task.
- **Example:** Finish Line's M2, Task 3: "list the user's repositories, newest first".
- **From:** D40 (Tasks one after another, no Task branches); ch. 15.

#### 7. Task Way, Contract First · W

- **Is:** how a Task is built: a fixed run of Build Steps. Version 1 has one Way, Contract First: Contract Writing, Contract Examination, Blind Test Writing, Code Writing, Refereeing.
- **Is not:** a choice in version 1. The Team lead chooses none.
- **Confused with:** the Build Stage. The Stage is the Playbook's container of Steps; the Way is which of those Steps a Task runs. With one Way, the two coincide.
- **Example:** Task 3 runs all five Steps, plus a Refereeing Fixes after each red Round.
- **From:** D40; first factory (three Ways).

#### 8. Task rules · W

- **Is:** the limits a Task cut must meet: how many Tasks, the criteria per Task, a proof named for each criterion. They sit in the Task Examination's brief.
- **Is not:** the first factory's Task Tests (five checks), though they play the same part.
- **Confused with:** the Task Examination, the Step that applies them.
- **Example:** the Manager rejects M2's cut because Task 2 has two outcomes in one Task.
- **From:** D20; ch. 15.

#### 9. Work Request · W (Later)

- **Is:** in the book, a request for new or changed behaviour after a release. It arrives only with the Feedback Phase, on the Later list.
- **Is not:** an owner fix request. Version 1 has no Work Requests at all.
- **Confused with:** the first factory's Work Request: any change waiting for Planning, including a Spec Correction from Delivery (see B2).
- **Example:** after version 1.1, "add a weekly digest e-mail" from a demo note.
- **From:** D15; ch. 9.

#### 10. Assignment · not in the book

- **Is:** in the first factory, one Engineer started once: one brief in, one report out.
- **Is not:** a term of the new design. The book has no word for an agent's lifetime (see C1).
- **Confused with:** Step instance. In the new design, a brief (the context pack) and a report come per Step instance, but one Engineer pane can do several Step instances of one Task.
- **Example:** the Implementer of Task 3 does Contract Writing, Code Writing and a Refereeing Fixes in one pane.
- **From:** the factory in force (`jz-software-factory/GLOSSARY.md`); ch. 4 ("one pane per Task").

#### 11. Product Brief, Approved Spec · W (artefacts)

- **Is:** the Project's two founding documents. The Brief: one page the owner approves (D6). The Approved Spec: the spec the first Manager approved, on the golden path.
- **Is not:** owned by a batch. Both belong to the Project; batches are parts of the spec.
- **Confused with:** each other. The owner approves the Brief; the owner never reads the Spec.
- **Example:** `product-brief.md`, then the spec, both committed on `plan` and merged into `main` at Plan Merge.
- **From:** D6, D53; ch. 8, 16.

#### 12. Milestone Map · W (artefact)

- **Is:** Planning's list of Milestones in order, each with the spec sections it delivers.
- **Is not:** settled as one per Project or one per batch (see B3).
- **Confused with:** the Release Batches. Slicing writes both in one Step ("Release Batch and Milestone Map Writing").
- **Example:** `skeleton`: M1 sign-in, M2 repository list, M3 deploy path; batch 2: M4 to M7.
- **From:** D22; ch. 16.

#### 13. Branches · W

- **Is:** the work tree, in Git. `plan` for Discovery and Planning; `batch/<name>` per Release Batch; `m/<id>` per Milestone. Tasks have none (D40).
- **Is not:** a Phase marker. One branch can carry Steps of several Phases (`batch/<name>` carries the Manager's Steps and the Release).
- **Confused with:** Herdr Tabs. Each Tab has its own worktree on one branch (D59), but not one to one: the `discovery` and `planning` Tabs both work on `plan`.
- **Example:** M2's Steps commit on `m/2`; Merge and Cleanup merges `m/2` into `batch/skeleton`.
- **From:** D38, D40, D53, D59; ch. 6.

### The flow tree

#### 14. Playbook · F

- **Is:** the definitions of the flow: Phases, Stages, Steps, briefs, prompts, and which Step follows which Outcome. A graph that HQ follows (D58).
- **Is not:** the Company Protocol. The Protocol says who is who and the rules between them (the brigade); the Playbook says what they do (the recipe book).
- **Confused with:** a run. The Playbook never changes during a run; each batch pins the Playbook version it runs (D52).
- **Example:** `playbooks/default/` names the Step "Refereeing", its role (Referee), its Outcomes (`green`, `red-implementer`, `red-tester`) and its next Steps.
- **From:** D52, D58, D64; ch. 10, 14.

#### 15. Phase · F

- **Is:** one of the four big parts of a project's flow, as defined in the Playbook: Discovery, Planning, Delivery, Release.
- **Is not:** a unit of work. A Phase has no identity of its own; a *run* of it works on one work item (see A5).
- **Confused with:** a run of the Phase. "Delivery, once per Milestone" and "the Release runs again" speak of runs.
- **Example:** Delivery is one Phase in the Playbook, run three times for Finish Line's `skeleton` (M1, M2, M3).
- **From:** D15, D22; ch. 11.

#### 16. Stage · F

- **Is:** a part of a Phase, made of Steps: Delivery's Plan, Build, Harden, Review, Close.
- **Is not:** always run once per Phase run. Build runs once per Task; Review runs in Rounds.
- **Confused with:** a Round. Review is a Stage; a Review Round is one pass of it.
- **Example:** Delivery for M2 runs Build three times, one per Task.
- **From:** D20, D22; ch. 15, 16.

#### 17. Step · F

- **Is:** the smallest part of the flow, defined in the Playbook, and the factory's tick: each finished Step instance is one commit and push.
- **Is not:** the smallest unit of *work* (ch. 1 says so; see A2). The smallest work item is the Task.
- **Confused with:** Step instance. "Code Writing" is a Step; "Code Writing on Task 3, attempt 1" is a Step instance.
- **Example:** "Contract Examination", run by the Team lead, Outcomes `approve` or `reject Contract Writing`.
- **From:** "settled without a number" (the tick is a Step); D58.

#### 18. Agent Step, Machine Step, owner Step · F

- **Is:** the kind of a Step. An agent Step is done by an agent with a context pack. A machine Step is done by HQ, deterministically. Chapter 16 also marks owner Steps (👤), done by the owner.
- **Is not:** settled at two kinds or three (see B7).
- **Confused with:** the role. The kind says *what* does it (agent, HQ, owner); the role says *which* agent.
- **Example:** Full Verification is a machine Step; Contract Writing an agent Step; Brief Approval an owner Step.
- **From:** D20; ch. 15, 16.

#### 33. Examination · F (a kind of agent Step)

- **Is:** a role's check of another role's work before it goes on: the Manager's Task, Spec, Map and final Examinations; the Team lead's Contract Examination. Outcome `approve` or `reject <step>`.
- **Is not:** a review. A review is a fresh Reviewer's independent look; an Examination is the deciding role's own check.
- **Confused with:** Open Findings Decision, which only comes at a loop's Round limit.
- **Example:** the Manager's Examination of M2 reads the diff and Full Verification's CI result, then approves.
- **From:** D20, D58; ch. 15.

### The crossing

#### 19. Step instance · X

- **Is:** one Step of the Playbook, done once, on one work item (the Project, a batch, a Milestone or a Task). The thing that has a state, an Outcome, an events file and a commit.
- **Is not:** the Step itself (the definition), nor an agent (one agent can do many instances).
- **Confused with:** Step, and Assignment (card 10).
- **Example:** Refereeing, Round 2, on Task 3 of M2: its events in `.factory/events/<step-instance>.jsonl`, its report in `.factory/reports/<step-instance>.md`.
- **From:** D58, D59; ch. 12.

#### 20. Attempt · X

- **Is:** one try at a Step instance. A crash, reboot or out-of-memory kill makes a new attempt from the last commit (at most two reruns).
- **Is not:** a Round. A Round is a new pass of a loop because the work was not good enough; an attempt is a retry because the machine failed.
- **Confused with:** Round, and the ladder's "new attempt" (see C2).
- **Example:** Code Writing on Task 3 is killed for lack of memory; attempt 2 starts from the Step's base commit.
- **From:** D37; ch. 12.

#### 21. Round, Round limit · X

- **Is:** one pass of a repeating Stage or Step. The Round limit (1, 2 or 3, from the Rigor answer) caps review and examination loops; Refereeing has its own limit of 3.
- **Is not:** one thing. "Round" names three different repetitions (see A7).
- **Confused with:** attempt (card 20), and Interview Round, which is one topic of the interview, not a retry.
- **Example:** M2's Review Round 1 has two Required findings; Review Fixes runs; Review Round 2 is clean.
- **From:** D58; ch. 12, 15.

#### 22. Loop · X

- **Is:** a run of Rounds that ends on a clean Outcome or at its limit. HQ counts each loop (D58). A Task's "loop failure" is a Refereeing loop that reached its limit.
- **Is not:** defined in the book (see A8).
- **Confused with:** Round (one pass) and the ladder (what happens after a loop fails).
- **Example:** Task 3's Refereeing loop: red, red, red. HQ marks Refereeing `failed`; that is the Task's first loop failure.
- **From:** D58; ch. 12, 15.

#### 23. Outcome · X

- **Is:** how a Step instance ended, named by `hq step finish --outcome`. HQ derives the next Step instance from it.
- **Is not:** the state. `done` is a state; `red-tester` is an Outcome of a done Refereeing.
- **Confused with:** a verdict or a decision record, which may carry the same information in words.
- **Example:** Refereeing ends `red-tester`; HQ creates a Refereeing Fixes for the Tester, then Refereeing Round 3.
- **From:** D58; ch. 12.

#### 24. Step state, waiting reason · X

- **Is:** where a Step instance is: pending, ready, running, waiting, done, failed, skipped. A waiting or failed state carries a reason, such as `usage-limit` or `owner (paused)`.
- **Is not:** health. Silent and slow are flags on a running instance, not states.
- **Confused with:** Outcome (card 23).
- **Example:** two running instances become `waiting: usage-limit, until 15:00`, then running again.
- **From:** D37, D50, D58; ch. 12.

#### 25. Roll-up · X

- **Is:** the state of a Task, Stage, Milestone, Phase or the whole run, derived from its Step instances.
- **Is not:** stored. Nothing above a Step instance has a state of its own.
- **Confused with:** Stage instances, which the book does not define (see C4).
- **Example:** M2 is `failed` while Task 3's Refereeing is failed and undecided.
- **From:** ch. 12.

#### 26. Run · X

- **Is:** used for "everything one Project does" ("the run's state", "a product run", Run map), and for an agent running.
- **Is not:** defined anywhere (see A4).
- **Confused with:** Project, and a Phase run.
- **Example:** "Where is the run, exactly?" (ch. 12) means: where is Finish Line's flow now.
- **From:** ch. 5, 11, 12, 17.

#### 27. The failure ladder · X

- **Is:** one order for every failed Step instance: rerun after a crash; then the Team lead; then the Manager; then stuck; the owner only for a product choice.
- **Is not:** a loop. The ladder starts *after* a loop has failed.
- **Confused with:** escalation, which is one rung (Team lead to Manager), by choice.
- **Example:** Task 3's second loop failure: the Manager splits M2.
- **From:** D37, D58; ch. 12.

#### 28. Stuck · X

- **Is:** a run that stalls with no single Step waiting on the owner. HQ marks it `waiting: owner (stuck)` and sends one Pushover.
- **Is not:** slow. Slow is a flag on one running instance.
- **Confused with:** failed. A failed instance has a decision to take; a stuck run has run out of decisions.
- **Example:** the same Task fails its Refereeing loop three times.
- **From:** D37; ch. 12.

### Records and decisions

#### 29. Work record, runtime event · R

- **Is:** the two kinds of event. Work records say what the work produced, committed with the Step's work. Runtime events say what the machine is doing, kept in HQ's SQLite for 30 days.
- **Is not:** edits. State is what the events add up to.
- **Confused with:** each other: `step.started` and `step.finished` are work records; `step.ready` and `step.waiting` are runtime events.
- **Example:** `step.finished` for Code Writing on Task 3, with its commit, tokens and cost.
- **From:** D3, D30, D40; ch. 5, 12.

#### 30. Engineer report · R

- **Is:** an Engineer's report to its Team lead, a file in the Step instance's own commit (`.factory/reports/<step-instance>.md`).
- **Is not:** the pane's text. The Team lead reads it from Git.
- **Confused with:** the Milestone report (Records, a machine Step) and the Release Report.
- **Example:** the Referee's report: two failures, both on the Tester's side.
- **From:** D58; ch. 12.

#### 31. Finding record · R

- **Is:** one finding a check records with `hq finding`; each check also closes with its count, zero included.
- **Is not:** a Friction Report. A finding is about the product's work; friction is about the factory.
- **Confused with:** the Outcome `findings` of a review, which only says whether any were Required.
- **Example:** Milestone Review Round 1 records three findings, two Required.
- **From:** D21; ch. 15.

#### 32. Decision record, decision log · R

- **Is:** a work record of a decision and its reason. The Manager's are its decision log.
- **Is not:** an Outcome, though an answer to an escalation is both a decision record and an Outcome.
- **Confused with:** Blocker Decision, which is the owner's.
- **Example:** "split M2 into M2 and M5: Task 3's loop failed twice".
- **From:** ch. 12, 13.

#### 34. Escalation · R

- **Is:** a Team lead's request for the Manager's decision on a Step (`hq escalate`).
- **Is not:** a Blocker. It never reaches the owner.
- **Confused with:** the ladder, which escalates by rule; an escalation is by choice.
- **Example:** the Team lead cannot tell whether a criterion is wrong; it escalates Task Cutting.
- **From:** D58; ch. 12.

#### 35. Blocker Decision · R

- **Is:** a decision only the owner can take, without which the work cannot go on (`hq blocker`).
- **Is not:** a Product Question, which has a default and does not block.
- **Confused with:** `waiting: owner (…)` conditions only the owner can fix (a login expired), which HQ raises, not an agent.
- **Example:** the GitHub App's callback URL points at a preview address; only the owner can change it.
- **From:** D37; ch. 8, 12.

#### 36. Product Question · R

- **Is:** a product choice met during unattended work; the agent takes a default, logs it (`hq default`), and goes on.
- **Is not:** blocking, in version 1 (Autopilot).
- **Confused with:** Blocker Decision.
- **Example:** "Does an archived repository still show?" Default: no, logged.
- **From:** D42; ch. 8.

#### 37. Open Findings Decision · R

- **Is:** the deciding role's call when a review or examination loop reaches its Round limit with findings open.
- **Is not:** an Examination.
- **Confused with:** escalation.
- **Example:** after Review Round 2, one finding stays open; the Manager accepts it with a reason.
- **From:** D58; ch. 12.

#### 38. Owner fix request · R

- **Is:** the owner's **Something's wrong**, after a release. The standing Manager turns it into a fix Milestone, or a Blocker if it changes the product.
- **Is not:** a Work Request (none exist in version 1).
- **Confused with:** a demo comment, which is only a note.
- **Example:** "Sign-in loops back to the home page on my phone."
- **From:** D56; ch. 16.

#### 39. Repair · retired

- **Is:** in the first factory, a Stage of the Pit Stop that changes the factory's own files (Repair Milestones).
- **Is not:** part of the Factory Floor any more. Repairs to the factory happen in the factory's own repository, in the Shipyard (D15, D36).
- **Confused with:** "the repair" in Pushovers (the exact command that fixes a condition, ch. 12, 17), and roll forward (fix Milestones).
- **Example:** a friction card swiped right becomes a GitHub issue in the factory's repository, fixed there.
- **From:** D15, D43; ch. 11.

## 4. The relations

The diagram [01-work-and-flow.d2](01-work-and-flow.d2) draws this section.

**The work tree (what is built).**

- The Pi has at most one active Project at a time (D51).
- A Project has one Product Brief, one Approved Spec and one or more Release Batches, the first of them the walking skeleton.
- A Project has one Milestone Map, or one per batch: the book says both (B3).
- A Release Batch has one branch (`batch/<name>`), one Manager, one set of pins, one or more Milestones (fix Milestones included), and one measurement record.
- A Release Batch is taken live by its Release, which runs once, or again after each fix Milestone.
- A Milestone belongs to one Release Batch, and has one branch (`m/<id>`), one pull request, one Team lead, one work container and one Herdr Tab.
- A Milestone has one or more Tasks, built one after another on its branch, in one worktree.
- A Task belongs to one Milestone, has no branch, and runs the one Task Way, Contract First.

**The flow tree (how it is done).**

- A Playbook names the Company Protocol it runs on, and defines four Phases in version 1.
- A Phase has one or more Stages; a Stage has one or more Steps.
- A Step has one kind (agent or machine; owner Steps are B7), one role if it is an agent Step, its inputs and outputs, and its allowed Outcomes.
- The Playbook links Steps into a graph: each Outcome of a Step names the next Step (D58).

**The crossing (one occurrence).**

- Each Phase run works on one item of the work tree:

  | Phase | One run works on | Runs |
  |---|---|---|
  | Discovery | the Project | once per Project |
  | Planning | the Project | once per Project in version 1 (plus amendments through `hq start architect --change`) |
  | Delivery | one Milestone (its Build Stage: one Task) | once per Milestone, fix Milestones included |
  | Release | one Release Batch | once per batch, again after each fix (C5) |

- A Step instance is a run of exactly one Step, on exactly one work item.
- A Step instance has one state at a time, one Round number when its Step repeats, and one or more attempts.
- A finished Step instance has one Outcome, one events file and one commit (with the exceptions in B5).
- A Step instance has zero or one Engineer report, and zero or more finding records (checks only).
- A Round groups the Step instances of one pass of a loop; a loop has one or more Rounds, up to its limit.
- A standing role's agent (the Manager, a Team lead) does many Step instances; an Engineer's pane does the Step instances of one role on one Task (ch. 4).

**One worked example: Finish Line, M2, Task 3.**

1. Delivery runs on M2 (a Phase run on a Milestone).
2. Its Plan Stage's Steps work on M2: Start Check, Milestone Study, Task Cutting, Task Examination.
3. Build runs on Task 3: Contract Writing, Contract Examination, Blind Test Writing, Code Writing, Refereeing Round 1.
4. Refereeing Round 1 ends `red-tester`. HQ creates Refereeing Fixes (Tester) and Refereeing Round 2: two new Step instances on Task 3.
5. Round 2 ends `green`. Build runs on Task 4.
6. Harden, Review and Close work on M2 again. Close's Merge and Cleanup merges `m/2` into `batch/skeleton`.

Each line above is one or more Step instances. Each is "a Step of the flow tree × an item of the work tree".

## 5. The findings

Kinds: **(a) wording:** the design is clear, the text is blurry. **(b) contradiction:** two places say different things. **(c) gap:** the design does not decide. For each (c), the options and what each would change; no recommendation is a decision.

Counts: 11 (a), 7 (b), 6 (c).

### (a) Wording

- **A1. "Units of work" mixes the two trees.** Teaching 2.1 ("the units of work (Phase, Milestone, Task, Step)"), ch. 1's "The units, from big to small" (Phase, Stage, Step, Release Batch, Milestone, Task in one list), and the glossary's "Units of work" table (both trees, plus Approved Spec and Task rules). Fix: two lists, work and flow, and the Step instance where they cross.
- **A2. Step is "the smallest unit of work"** (ch. 1) but "the smallest unit of the flow" (glossary). The second is right; the smallest work item is the Task.
- **A3. Project is not a glossary term,** though it is the root of the work tree: "active project", "project finished", `project.yaml`, "one control container per project", "Planning runs once per project".
- **A4. "Run" is undefined.** "The run's state", "a product run", "Run map", "where is the run, exactly?". It seems to mean "everything one Project does". It also means an agent running and a CI run.
- **A5. One word for the definition and for one run of it.** "Delivery, once per Milestone", "the Release runs again", "the Release fails": a Phase run, not the Phase. Only Step has a separate word for its occurrence (Step instance). Stage and Phase have none.
- **A6. Where a Step instance "sits".** Ch. 12 and the glossary list "Phase, Stage, Milestone, Task". Release Steps and the Manager's batch Steps sit on a Release Batch; Discovery and Planning Steps sit on the Project. Better: "the work item it works on".
- **A7. "Round" names three repetitions.** (1) A pass of a retry loop counted against a limit (Refereeing, Review, Spec and Map Review, examinations). (2) One topic of the interview (Interview Round): no limit, no failure. (3) The first factory's Round, "one pass of a Stage", where its Referee Round was explicitly *not* a Round. Interview Round is the odd one out.
- **A8. "Loop" is used, not defined.** D58 ("HQ counts every loop"), ch. 12 ("a Task's first loop failure"), ch. 15. It is the level between a Round and the ladder, and the ladder counts loops, not Rounds.
- **A9. Who opens a fix Milestone at Release Candidate.** Ch. 16: "a red result creates a fix Milestone", passive, in HQ's machine Step. The glossary says the Manager opens fix Milestones, and HQ takes no decisions (D17, D37). Same family as G3.
- **A10. The first Manager "is started with a Release Batch"** (settled without a number; ch. 4, 13) before any batch exists: it works on `plan` as `manager-1` and approves the spec and the map for every batch. The text could say: it is started for the batch Slicing will name first.
- **A11. "Repair" has two senses.** The first factory's Repair Stage (retired, D15) and "the repair" in Pushovers (the exact command, ch. 12, 17).

### (b) Contradictions

- **B1. Task: "one Engineer finishes and proves alone"** (glossary, ch. 1) against Contract First on every Task (ch. 15, D40): an Implementer, a Tester and a Referee, plus the Team lead's Contract Examination. The words come from the first factory, where Build then Test made them true. The likely meaning is a size ("small enough to build and prove on its own"); the text says a staffing rule.
- **B2. "(kept) marks a term that keeps its meaning"** (glossary) against terms whose meaning changed:
  - Release Batch: first factory, the Work Requests the owner takes into one Planning, one spec, one Release. Now, a part of one spec, cut by Slicing; one spec has many batches.
  - Work Request: first factory, any change waiting for Planning, Spec Corrections from Delivery and failed Releases included. Now, only after a release, with Feedback (Later).
  - Round (not marked kept, but carried): see A7.
- **B3. One Milestone Map, or one per batch?** Ch. 11: Planning produces "Release Batches …, each with its Milestone Map". Glossary, ch. 8 and ch. 16 (Slicing's "Release Batch and Milestone Map Writing", Map Review, Map Examination): one map.
- **B4. Task branches.** D38's row lists `m/<id>/t<n>`. D40 removed Task branches, and ch. 6 is right, but D38's row has no "narrowed by D40" note, unlike D3, D27, D30 and others.
- **B5. "Each finished Step is one commit and push"** (the tick; glossary, ch. 5) against:
  - machine Steps with no agent to commit (Start Check, Full Verification, Merge and Cleanup, Release Candidate, Deploy, Smoke Proof Walk, Next Batch), while the Git keeper commits only Records, pins and the Release Report (D59);
  - Init's Steps, whose events all go into the repository's first commit (ch. 16).
  Who records `step.finished` for these, and where, is not said. This widens G2 (`setup.verified`, Brief Approval).
- **B6. A Step instance's identity includes its attempt number** (glossary, ch. 12), but the state diagram moves *the same* instance back to ready with attempt + 1 (`running → ready`, `failed → ready`). If the attempt is part of the identity, a rerun is a new instance with its own events file; if not, the definition is wrong. The Round number, which does tell two Refereeing instances apart, is not in the definition at all.
- **B7. Two kinds of Step, or three?** The glossary and ch. 15 define two (agent, machine). Ch. 16 marks owner Steps (👤 Init Questions, Brief Approval, "the owner does it" in Setup). Ch. 12 makes Brief Approval a Step that *waits* for the owner (`hq step wait`); ch. 8 makes it an owner action that reaches HQ directly and is recorded as an owner touch. Which Step instance holds Brief Approval's state, and who moves it, is open (with G2).

### (c) Gaps

- **C1. No word for an agent's lifetime; is "Assignment" kept?** The first factory's Assignment (one agent started once: one brief, one report) split in the new design: the brief and the report now come per Step instance, while one Engineer pane does every Step of its role on one Task (ch. 4). D41 (standing roles or a fresh agent per Step) is still open.
  - Option A, drop the term: Step instance carries brief and report; "pane" names the agent. Changes: nothing in the design; the book needs a sentence on what replaced Assignment.
  - Option B, Assignment = one pane's lifetime (one role, one Task): changes the Run map and cost lines, which could then group by agent.
  - Option C, Assignment = one Engineer's Step instance: a synonym, and it would break if D41 later chooses a fresh agent per Step.
- **C2. What a ladder retry reruns.** "One retry cycle for the Task" (Team lead) and "a new attempt" (Manager): the Refereeing loop only, or the Task's Build from Contract Writing? New Step instances (new Rounds) or new attempts of failed ones?
  - Option A, new instances of the whole Build for the Task: clean history; costs every Step again.
  - Option B, a new Refereeing loop only: cheapest; a wrong contract survives.
  - Option C, the deciding role names the Step to restart from (like an examination's `reject <step>`): flexible; needs that in the decision record.
  Each changes B6's identity scheme and HQ's counting.
- **C3. A fix request once the next batch has started.** The glossary: the fix Milestone is opened "in the latest released batch". Ch. 16: after its Next Batch Step the old Manager stops, and "the next batch's Manager takes fix requests from then on". The released batch's branch is already in `main`.
  - Option A, reopen the released batch (a new branch from `main`, its Release again): keeps "fix in its own batch"; a second live branch beside the running batch.
  - Option B, the fix joins the running batch and ships with its Release: no new branch; the fix waits for that batch.
  - Option C, a one-Milestone fix batch, like the first factory's Urgent Bug Batch: fast; one more kind of batch, and D51's "one batch at a time" caps need a rule.
- **C4. Is there a Stage instance?** Build runs "per Task", Review "per Round"; the roll-up names Stage states. The book never says whether a Stage run is a thing of its own.
  - Option A, no: a Stage's state is the roll-up of the Step instances of that Stage on one work item. Nothing new to store.
  - Option B, yes: Stage instances with their own events. More records; makes Review Rounds and Build-per-Task explicit in the Run map.
- **C5. A failed Release that runs again.** "The Release runs again from Readiness": a Round of the Release Phase (Round is defined only for Stages and Steps), a new Release run, or new Step instances in the same run? It matters for the stuck rule ("a Release has failed twice in the same batch"), and for the Release Report and measurement record ("one per batch").
  - Option A, new Release run per try: the stuck rule counts runs; a Release Report per run.
  - Option B, one Release run with Rounds: one report per batch, as the measurement record says.
- **C6. Steps above a Milestone on the Run map.** The Run map is "Release Batch → Milestones → Tasks → Steps" (ch. 17). Discovery and Planning (on the Project) and Release (on the batch) have no place in it.
  - Option A, a Project row and a batch row with their own Step tracks.
  - Option B, Phase tracks above the batch tracks.
  This is Web App design, for the slice that builds the Run map.

## 6. DDD notes

Domain-driven design (DDD) is a way to design software by first modelling the subject it serves (its *domain*) in the words its experts use. Here the domain is the factory itself. Only the ideas that helped this round are below.

- **Ubiquitous language.** One set of words, each with one meaning, used the same way by the owner, the book, the Playbook, `hq`'s verbs and the event names. When a word means two things, the model is unclear, and so is the code that will follow it.
  - Factory example: "Round" (A7) and "Release" (A5) each carry more than one meaning today. This round's inventory is the first draft of the factory's ubiquitous language for work and flow.
- **Identity, or "entity" in DDD.** A DDD entity is a thing with an identity that lasts while its details change.
  - Factory example: Milestone M2 is still M2 (branch `m/2`) when its state goes from running to done. A Step instance too: Refereeing Round 2 on Task 3 stays that instance from ready to done. B6 is, in DDD terms, a question about an entity's identity.
- **Value object.** A thing defined only by its values, with no identity: two equal ones are interchangeable.
  - Factory example: the Outcome `red-tester`, a waiting reason, the Rigor answer `standard`.
- **Knowledge level and operational level.** An analysis pattern (from Martin Fowler, also in Eric Evans's DDD book): one level holds the *rules and types* (rarely changes), the other the *occurrences* (changes all the time), and each occurrence points to its type.
  - Factory example: the Playbook is the knowledge level (Phase, Stage, Step); the Step instance, the Milestone and the events are the operational level. This is exactly the line A1 and A5 blur.
- **Domain event.** Something that happened in the domain, named in the past tense, and kept.
  - Factory example: `step.finished`, `setup.verified`. The book already stores state as events and derives it (ch. 12, "events, not edits"); that style is called event sourcing.
- **Used lightly, for Round 2:** *aggregate* (a cluster of things changed together, with one root guarding its rules; the Milestone, with its Tasks and their Step instances, is a candidate) and *bounded context* (a part of the system inside which each word has one meaning). A first sign of two contexts: "Milestone" and "Task" mean Backlog.md items in the Shipyard (D36), and the factory's own units on the Factory Floor.

### The naming clash: "entity"

The teaching book calls the things that exist and run "entities" (Factory HQ, a container, the mailbox; chapter 2, "The entities"). DDD's entity is something else: any concept with a lasting identity, running or not. A Milestone is a DDD entity; Factory HQ, in the book's sense, is an entity but, in DDD's, one instance of a component.

Options (no rename made here; the choice is the consolidation session's, then the owner's):

- **A. Keep the book's word; qualify DDD's.** The model always writes "DDD entity" or "a thing with identity". Cheapest; the reader must keep two meanings apart.
- **B. The book says "component" for the things that run.** Chapter 3 is already titled "Components", and "Entity catalogue" would become "Component catalogue". One rename in the pilot; frees "entity" for the model.
- **C. The model avoids the word "entity" entirely** and says "identity" ("Milestone has an identity: `m/<id>`"). No clash, but the owner learns DDD without its most common word.

Suggestion for the parent: B for the book, with C in the model meanwhile, since teaching DDD later with two meanings of "entity" in one book costs more than one rename now.

## 7. Questions this round could not settle

1. Is the anchor table (§4: which work item each Phase run works on) the book's intent? It is read off ch. 11, 15 and 16, never stated.
2. Should Interview Round keep its name (A7), or is "Round" kept for loops with limits only?
3. For B1, the first factory's Task Tests asked "can one Engineer finish and prove it alone?". Is the new design's intent the same size test, or something else?
4. For B5 and B7 (with G2): are machine and owner Steps' records committed by the Git keeper (widening D59), or by the next agent Step, or not committed at all?
5. Which of the (c) findings belong to the testing design session, and which to a slice (C6 to the Web App slice; C2 and C5 probably to slice 3)?
