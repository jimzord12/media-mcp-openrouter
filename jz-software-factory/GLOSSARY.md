# Factory glossary

Every term the JZ Software Factory coins, except as [the rules for terms](#rules-for-terms) say, with its one definition. A definition here says what the term means. The rules around it (who does it, when, how often) are in the file that describes it.

## Rules for terms

- **A term explains itself.** Someone who was away for weeks must understand it without asking. Prefer the longer name that carries its context: "Work Request Pool", not "the pool".
- **One definition for each term, here.** Other factory files use the term as written here and do not define it again. The one exception: the section that describes a term may open with this file's definition, word for word.
- **Only the factory's own terms.** A term is listed when the factory coined it, or when it is an ordinary word the factory uses in a narrower sense, such as "Task". Ordinary words in their ordinary sense are not listed.
- **A new term arrives with its definition.** A change that coins a term adds it here in the same change. The reviewer of that change checks the new term against this file: no second name for a thing that has one, no second meaning for a name in use.
- **A Step's table is its definition.** A Step's name follows these rules and carries capitals, but it is not listed here: its table in its Phase file defines it. The same holds for what one Step hands the next inside its Stage, which is described in plain words. Either is listed here, like any term, once a file other than its own Phase file uses it.
- **Write a term exactly as shown here, capitals included.** Most terms carry capitals, so a reader can tell "a Task" from a task in the ordinary sense. A few are shown without, such as "owner", and are written without.
- **This is the glossary of this directory.** A project's own glossary points here and does not repeat these terms.

The terms are grouped by where they are used. Each term appears once.

## The framework

| Term | Means |
|---|---|
| JZ Software Factory | The framework in this directory: a fixed way to take software from a request to a live version and back to new requests, run by agents and one owner. "The factory" for short. |
| Factory Core | The part of the factory that is the same in every project and never names one. |
| Project Choices | The few things a project chooses for itself, kept outside the factory's directory, such as where its backlog, its Machinery Friction Inbox and its Evaluation Cases are kept. The Project Choices Template lists them. |
| Skill Pack | The set of agent skills a project installs. |
| Overlay Skill | A skill adapted from an installed one: a new skill, committed, under a new name, that says which installed skill and version it starts from and what it changes. The installed skill stays untouched. |
| Rigor Level | How much robustness the work must buy. |
| The Switch | The one pull request that puts the factory in force in a project: the project's instruction files point at the factory's directory, the project's Project Choices file is written, and what the project worked by before is retired. |
| Machinery | The files that tell agents how to work: instructions, skills and agent profiles. The factory itself is Machinery. |
| Process Element | A Phase, a Stage or a Step. All three are described with the same fields. |
| Process Element Template | The base fields every Process Element is described with. |
| Phase Template | The form for a Phase: the Process Element Template as a Phase fills it. |
| Stage Template | The form for a Stage: the Process Element Template plus what a Stage adds. |
| Step Template | The form for a Step: the Process Element Template as a Step fills it. |
| Project Choices Template | The form a project copies to write its Project Choices. |
| Evaluation Case Template | The form for one Evaluation Case's file. |
| Phase | One of the five top-level parts of the factory's loop: Planning, Decomposition, Delivery, Release, Feedback. A Phase contains Stages. |
| Stage | One part of a Phase, with its own input, output and exit check. A Stage contains Steps. |
| Step | The smallest Process Element: one piece of work inside a Stage, with no children. |
| Round | One pass of a Stage that repeats. |
| the findings fall | A Round finds fewer findings that must be fixed than the last Round before it that ended without approval. In Spec Approval and Milestone Map Approval that is always the Round just before. With no such Round, the findings fall. The findings of the Round's Reviewer, and of the Manager's own examination where the Round has one, count, the same way in each Round. |
| Flow | A named run of Stages that is used as one unit, such as the Milestone Flow. |
| Handover | The one thing a Process Element hands to the next: what the first produces and the second accepts. |
| Tunable Value | A number, a limit or a default that someone may want to change. |
| Tunable Values Block | The short table near the top of a file that holds the Tunable Values the file's rules use. |
| Owner Needed Marker | The dot on a diagram's node that shows the owner is needed there: filled when always, hollow when only on some paths. |

## Roles

| Term | Means |
|---|---|
| owner | The human the factory works for. Picks each Release Batch, answers what only the owner can answer, and approves each deploy, except one the Manager approves on a Deploy Grant. |
| Manager | The overseer of one Release Batch, from the moment the owner picks it until its Release. It starts the other roles, examines what they produce, and decides. |
| Product Analyst | The role that finds out what is wanted. It runs the product side of Planning and runs Feedback. |
| Solutions Architect | The role that shapes how it will be built. It runs the technical side of Planning and runs the Spec and Code Survey and Milestone Slicing. |
| Team lead | The role that owns one Milestone from its plan to its merged pull request. It supervises the Milestone and is its Context Bank. |
| Context Bank | The Team lead's second job: it researches the Milestone first and hands each Engineer the context that Engineer needs. |
| Engineer | An agent a Team lead starts for one Assignment. It gets one brief, does one job and returns one report. |
| Implementer | The Engineer that writes a Task's code. |
| Tester | The Engineer that writes a Task's tests from the Task Contract or the criteria, without seeing the code. |
| Referee | The agent that joins the Implementer's code and the Tester's tests, runs them, and tells the Team lead whose side each failure is on. |
| Edge-case Tester | The Engineer that looks for edge cases after the code exists and does the Proof Walk. |
| Polisher | The Engineer that tidies finished work without changing what it does. |
| Reviewer | A fresh, independent agent that reviews finished work and never edits it. |
| Scout | A read-only agent that a role starts to look something up while it researches. |
| Release Engineer | The role that runs the Release Phase. |
| Handoff Note | The short file a Manager or a Team lead commits when a fresh session of its role succeeds it: only what the factory's other files do not say, such as the next action, the open questions and the work in flight. Its successor deletes it. |

## Requests, batches and units of work

| Term | Means |
|---|---|
| Work Request | One request for a change to the software, waiting for Planning. It has one Planning Input Kind and one Request Source. |
| Work Request Pool | Every Work Request that waits for Planning. The owner picks from it. |
| Release Batch | The Work Requests the owner takes from the Work Request Pool into one run of Planning. A Release Batch becomes one spec and one Release. |
| Urgent Bug Batch | A Release Batch that holds one urgent Bug Report and nothing else, so the fix does not wait for other work. |
| Batch Branch | The Git branch of one Release Batch. The batch's Milestones merge into it, and Release merges it into the main branch, so the main branch holds released work only. |
| Batch Size Cap | The most that the Size Scores of one Release Batch may add up to. |
| Size Score | A number for how big one Work Request is, counted in the factory's own units of work: Tasks and Milestones. |
| Milestone | One deliverable piece of a spec: one branch, one pull request and one full review, owned by one Team lead and made of Tasks. It delivers something a Proof Walk can show. |
| Task | The smallest piece of a Milestone that one Engineer can finish and prove alone. It passes the Task Tests. |
| Task Tests | The five checks a Team lead runs on every Task it cuts, to show that one Engineer can finish and prove the Task alone. |
| Milestone Notes | The Team lead's one page about a Milestone, for whoever reads the work later. |
| Assignment | One Engineer started once: one brief in, one report out. |
| Idea Draft | An idea nobody has yet met as a problem, kept as a draft until the owner takes it up. A Product Idea Draft is about the software, a Machinery Idea Draft about the factory. |

## Planning

| Term | Means |
|---|---|
| Planning | The first Phase. It turns a Release Batch into an Approved Spec. |
| Planning Input Kind | What sort of Work Request an input is. One of: Feature Request, Enhancement Request, Bug Report, Performance Report, Spec Correction. |
| Feature Request | A Work Request for a capability that does not exist yet. |
| Enhancement Request | A Work Request to change a capability that is already shipped. |
| Bug Report | A Work Request that says shipped behaviour differs from the spec. |
| Performance Report | A Work Request that says shipped behaviour is too slow or costs too much. |
| Spec Correction | A Work Request from Delivery, which found the spec wrong or missing a decision. |
| Request Source | Where a Work Request comes from. One of: the owner; users, through Feedback; Delivery, as a Spec Correction; Release, when a Release fails. |
| Planning Path | The Stages of Planning that one Planning Input Kind runs, and the kind of spec they end in. |
| Delta Spec | A spec that describes only a change to behaviour already shipped. |
| Planning Intake | The Stage of Planning that names each input's kind and source, finds duplicates and chooses the Planning Path. |
| Owner-approved Spec | An Approved Spec whose approver was the owner, or a spec the owner approved outside Planning that the project's Project Choices name under Specs Approved Outside Planning. |
| Classified Planning Request | What Planning Intake produces: an input with its kind and its source recorded, with the spec and section it carries out when it carries out an Owner-approved Spec, and with the Planning Path of its Release Batch. |
| Intent Interview | The Stage of Planning that finds what is really wanted, by asking the owner one question at a time. |
| Statement of Intent | What the Intent Interview produces: the outcome wanted, the user, what success is, the constraints, and what is out of scope. |
| Option Shaping | The Stage of Planning that widens a rough intent into options and has the owner choose one, or records that an Owner-approved Spec leaves no product point open. |
| Chosen Option | What Option Shaping produces: the option the owner picked, with the Statement of Intent it answers, the rejected ones and why, and the technical choices made for it. When an Owner-approved Spec leaves no product point open, the record of that stands for the pick. |
| Stack Choice | A technical choice big enough that the owner decides it. |
| Library Choice | A technical choice that is not a Stack Choice. |
| Spec Writing | The Stage of Planning that checks the assumptions, then writes the spec or the Delta Spec. |
| Assumptions Check | The Step of Spec Writing in which what is assumed is listed before the spec is written, and the owner corrects the list. |
| Capability Map | The list of independent capabilities in a request, written before the spec when a request holds several. |
| Draft Spec | What Spec Writing produces: a spec in which every success criterion can be tested, not yet approved. |
| Spec Approval | The Stage of Planning in which a fresh Reviewer looks for gaps and criteria that cannot be tested, and then the approver says yes. |
| Approval Round Limit | How many Rounds Spec Approval or Milestone Map Approval runs before the Manager decides whether more run. |
| Approval Round Ceiling | The most Rounds Spec Approval or Milestone Map Approval runs without the owner. |
| Approved Spec | What Planning produces: one spec file in the repository, with the approver's explicit yes. |

## Decomposition

| Term | Means |
|---|---|
| Decomposition | The second Phase. It turns an Approved Spec into the Milestone Map. |
| Spec and Code Survey | The Stage of Decomposition that reads the spec and the code it touches, and maps what depends on what and where the risks are. |
| Dependency Map | What the Spec and Code Survey produces: every spec section, what it depends on, and its risks. |
| Milestone Slicing | The Stage of Decomposition that cuts the spec into Milestones and puts them in order. |
| Draft Milestone Map | What Milestone Slicing produces: the Milestones with their spec links, their proof idea and their dependencies, not yet approved. |
| Milestone Map Approval | The Stage of Decomposition in which a fresh Reviewer checks the Draft Milestone Map against the spec, the approver says yes, and the Milestones are recorded. |
| Milestone Map | What Decomposition produces: the approved Milestones in order, each linked to the spec sections it delivers. |

## Delivery

| Term | Means |
|---|---|
| Delivery | The third Phase. It turns one Milestone into a merged pull request with its milestone report. It runs once for each Milestone. |
| Delivery Cycle | One Milestone Flow and the Pit Stop after it. |
| Milestone Flow | The Flow that delivers one Milestone, from Brief to Close. |
| Brief | The Stage of the Milestone Flow in which the Manager hands the Milestone to its Team lead. |
| design record | A dated record of a design conversation, whose later sections change earlier ones without editing them. |
| records map | One line for each record or file that rules written from a design record say someone writes, keeps or reads: where it lives, who writes it, who merges it, and which later Step reads it. |
| Research | The Stage of the Milestone Flow in which the Team lead studies the Milestone, cuts its Tasks and picks each Task's Task Way. |
| Build | The Stage of the Milestone Flow in which each Task is built and tested by its Task Way. |
| Harden | The Stage of the Milestone Flow in which the finished Tasks are checked for edge cases, walked through as a whole, and tidied. |
| Review | The Stage of the Milestone Flow in which a fresh Reviewer reviews the Milestone, in Rounds. |
| Prove | The Stage of the Milestone Flow in which the Team lead gathers the evidence and opens the pull request. |
| Examine | The Stage of the Milestone Flow in which the Manager checks the pull request and its evidence. |
| Close | The Stage of the Milestone Flow that merges the pull request, cleans up and sends the milestone report. |
| Evaluation Case Recording | The Step of Close in which the Team lead writes the Evaluation Case of each Task of the Milestone. |
| Pull Request Merge | The Step of Close in which the Manager merges the Milestone's pull request into its Batch Branch. |
| Task Way | How one Task goes from its brief to proven: a fixed run of Steps. One of: Contract First, Test First, Build then Test. |
| Contract First | The Task Way in which the Task Contract is written and examined first, and Test First follows. |
| Test First | The Task Way in which a Tester writes failing tests from the criteria while the Implementer writes the code without seeing them, and the Referee joins the two. |
| Build then Test | The Task Way in which the Implementer writes the code and then its own tests. |
| Task Contract | The small contract of one Task: its inputs, its outputs, its errors and the interface it touches. |
| Way Signals | The questions a Team lead answers for each Task to show which Task Way fits it. |
| Referee Round | One pass in which the Referee runs the tests against the code and gives its Referee Verdict. It is counted for one Task and is not a Round of a Stage. |
| Referee Verdict | What the Referee tells the Team lead: green, or each failure with its side. Code Side: the code breaks the contract. Test Side: the test asserts something the contract does not say. Contract Side: the contract allows both readings. |
| milestone evidence | The Team lead's report on a Milestone: what proves each acceptance criterion, the decisions taken, and what is still open. "The evidence" for short. |
| Proof Walk | A walk through the real feature on the real local stack, once for each acceptance criterion, as a script that can be run again. In a Milestone it is part of the milestone evidence. A smoke Proof Walk is the short one run against the live version. |
| milestone report | The report the owner gets when a Milestone is merged. |
| closing report | The Manager's last report, when its Release Batch ends. |
| escalation | Any other report to the owner. |
| Pit Stop | The Flow that follows each Milestone Flow and looks after the Machinery, from Agent Quick Triage to Repair. |
| friction | Anything in the Machinery or the tools that cost the work time or quality. A fault in the product is not friction. |
| Friction Report | One finding of friction met in the work, in one file. It is in one of four states: Open, Ordered, Watching, Closed. Agent Quick Triage's description says what each state means. |
| Machinery Friction Inbox | Where Friction Reports wait for the next Pit Stop: a folder in the project's repository, which the project's Project Choices name. |
| Pit Stop log | The one file in the Machinery Friction Inbox that lists every Pit Stop: the Milestone it followed, whether it was a Catch-up, and whether it has ended. |
| Catch-up | A Pit Stop in which nothing may be left to wait: every open Friction Report is decided. |
| Agent Quick Triage | The Stage of the Pit Stop in which the Manager rates every open Friction Report, quickly and roughly, by its Impact, its Complexity and its Risk. |
| Impact | How much a Friction Report or a Raw Signal hurts. One of, from worst to least: Blocker, Critical, Major, Minor. Agent Quick Triage's description says what each level means. |
| Complexity | How much work the fix for a Friction Report is. One of: Small, Medium, Large. Agent Quick Triage's description says what each level means. |
| Risk | How far a wrong fix for a Friction Report would spread. One of: Low, Medium, High. Agent Quick Triage's description says what each level means. |
| Triage Card | One rated Friction Report as it is shown to the owner, with the Manager's recommended outcome. |
| Owner Decision | The Stage of the Pit Stop in which the owner decides each Triage Card, with one of four outcomes: Fix Now, Schedule, Skip, Decline. Its description says what follows each outcome. |
| Machinery Improvement Order | A decided Triage Card as work to do: a change to the Machinery, with its outcome and the Pit Stop it was made in, which together say when it is due. |
| Repair | The Stage of the Pit Stop in which a Team lead carries out the Machinery Improvement Orders that are due. |
| Repair Milestone | A Milestone that carries out Machinery Improvement Orders. Repair's Team lead cuts it, and owns every Repair Milestone of its Repair. The orders take the place of the spec. For a change to the Machinery, the Form Check and the Behaviour Check take the place of Harden and Review. |
| Form Check | The review of a change to the Machinery for its form: the right file, no duplication, something an agent can act on. A fresh Reviewer runs it. |
| Behaviour Check | The proof that a change to the Machinery changes what agents do: the situation that went wrong is staged, and fresh agents run it on the old instructions and on the new ones, with a judge ruling on each run. |
| Proven by Observation | How a Machinery Improvement Order is proven when a Behaviour Check cannot prove it: its Friction Report is set to Watching, and the next Pit Stop checks whether the friction came back. |

## Release

| Term | Means |
|---|---|
| Release | The fourth Phase: it makes one Release Batch live as one version. "A Release" is one run of it. |
| Release Readiness | The Stage of Release that runs the pre-launch checklist and writes the release notes and the rollback plan. |
| Release Candidate | What Release Readiness produces: the checked batch with its release notes and its rollback plan. |
| Deploy Approval | The Stage of Release in which the owner reads the release notes and the rollback plan and says yes, or the Manager says yes itself on a Deploy Grant when the deploy is not dangerous. |
| Deploy Decision | The Step of Deploy Approval that gives one version the deploy's yes: the owner's, or the Manager's on a Deploy Grant when the deploy is not dangerous. |
| Deploy Grant | A project's standing permission, given in advance, for the Manager to give the deploy's yes itself for every deploy it judges not dangerous by Deploy Decision's danger tests and the grant's own limits. The Project Choices say where a project records it and its limits. |
| Approved Release | What Deploy Approval produces: the Release Candidate with the deploy's yes for its version, the owner's or the Manager's on a Deploy Grant, and its version tag. |
| Deploy and Verify | The Stage of Release that merges the Batch Branch into the main branch, deploys, runs the smoke Proof Walk against the live version, watches the logs, and rolls back on failure. |

## Feedback

| Term | Means |
|---|---|
| Feedback | The fifth Phase. It turns real use of the live version into Work Requests. It runs outside any Release Batch and never picks one. |
| Signal Collection | The Stage of Feedback that gathers what arrived since the last run. |
| Raw Signal | One thing real use showed, with its source and a link: a user's issue, an error in the logs, or a note from the owner. |
| signal list | The file that one run of Feedback writes: the time it collected up to, every Raw Signal of the run, and what became of each. |
| Signal Triage | The Stage of Feedback that removes duplicates, reproduces each bug, and gives each Raw Signal a Planning Input Kind, a Request Source, an Impact and a Size Score before it enters the Work Request Pool. |

## Factory evaluation

| Term | Means |
|---|---|
| Factory Evaluation | Measuring whether a change to the factory made it better or worse, in quality, speed and cost, by running real past work again. |
| Evaluation Case | One Task, or one scenario of a Behaviour Check, kept so that it can be run again: for a Task, the Task, the commit it started from, its Hidden Checks, and the measures of the real run; for a scenario, its situation and brief, the commit of the old instructions, the behaviour expected, and the rulings of the real run. |
| Hidden Checks | The tests merged with a Task in its real run. A Replay never sees them. They judge its result. |
| Replay | One new run of an Evaluation Case by the factory, to compare with the real run. |
| Evaluation Benchmark | The fixed set of Evaluation Cases that every change to the factory is replayed against. |

## Names not to use

| Not | Use | Why |
|---|---|---|
| Slice | Task | One name for the unit of work. |
| Metadata block | Tunable Values Block | The name says what the block holds. |
| Product Owner | Product Analyst | The owner is the human. |
| Input Work Pool | Work Request Pool | Its items are requests. |
| Work Batch | Release Batch | The name says what the batch becomes. |
| Owner Idea | A Work Request with its kind, and the owner as its Request Source | It names a source, not a kind. |
| User Feature Request | Feature Request | The kind does not depend on who asks. |
| Agent Rating | Agent Quick Triage | It is quick and rough. |
| The Manager "reviews" | The Manager "examines" | Only the independent Reviewer reviews. |
| Tester, for the role in Harden | Edge-case Tester | "Tester" is the role that writes tests without seeing the code. |
| Handover note | Handoff Note | A Handover is what one Process Element hands the next. |
