# Planning

| Field | Value |
|---|---|
| Purpose | Turn the Work Requests the owner picked into one spec that says what will be built and how it will be judged |
| Accepts | A Release Batch: the Work Requests the owner picked from the Work Request Pool |
| Produces | An Approved Spec: one file in the repository |
| Run by | The Product Analyst, then the Solutions Architect |
| Contains | 1 Planning Intake, 2 Intent Interview, 3 Option Shaping, 4 Spec Writing, 5 Spec Approval |
| Done when | The spec file is in the repository and records the explicit yes of its approver, the owner or the Manager as [Spec Approval](#spec-approval) says |
| Skills | none: the Steps name their skills |

Who runs it:

- The Run by field of each Stage and Step says which role runs it: [the Product Analyst](../roles/product-analyst.md) or [the Solutions Architect](../roles/solutions-architect.md). Their files say how each works with the owner.
- [The Manager](../GLOSSARY.md#roles) starts and briefs both, examines the Draft Spec before the approver sees it, and is the approver when [Spec Approval](#spec-approval) says so.

The Release Batch:

- **One Release Batch is one run of Planning, one spec and one Release.** Planning therefore accepts the batch as a whole and writes one spec for it. Each Spec Correction adds one more run, which edits that spec.
- **The batch gets its Batch Branch first.** When the owner picks the Release Batch, and before Planning Intake starts, the Manager cuts the Batch Branch from the main branch and names it `batch/<name>`, after the batch. The reason for the name's form: a branch named so is a Batch Branch, and one that still exists belongs to a Release Batch that is not yet released. The spec file, every other Handover of Planning and the batch's entries in the project's backlog are kept on it. The reason: the main branch holds released work only. [Release](release.md#release) says what the Manager marks in the Work Request Pool when it cuts the branch, and how a Work Request that a batch sends back to the Work Request Pool gets there. While Planning runs, a Work Request may join the batch or leave it. Whoever runs the Step in which that happens tells the Manager at once, and the Manager marks or unmarks its entry as Release says. An entry of the Work Request Pool that is merged into one of the batch's as a duplicate joins the batch in this sense.
- **A batch of mixed kinds takes one path.** [Planning Path Selection](#planning-path-selection) says which.
- **An urgent bug is always an Urgent Bug Batch.** A Release waits for the slowest Work Request in its batch, so an urgent fix travels alone.
- **The batch can change only while Planning runs.** At the [Batch Size Check](#batch-size-check) the owner may add a Work Request or take one out, and the [Spec Size Re-check](#spec-size-re-check) may send some back to the Work Request Pool. Once Planning ends, nothing joins or leaves a Release Batch without a new spec.
- **A Spec Correction belongs to the batch whose spec it corrects.** It comes from [Delivery](../GLOSSARY.md#delivery) while that batch is running, and it is not picked from the Work Request Pool. Planning runs for it alone, on its own path, and ends in an edit of that batch's Approved Spec. In that run the Spec Correction is the whole input: where a Stage below says "the batch", read the Spec Correction.
- **A Spec Correction only corrects.** It fixes what the running batch's spec has wrong or leaves undecided. A change that adds scope the Approved Spec did not hold is not a Spec Correction: it is a new Work Request for the Work Request Pool. The reason: a Spec Correction is exempt from the size checks, so it must not carry new work into a batch.

Every Handover inside Planning is written down, with any yes it needs written on it. The next Stage may be run by another role in another session, and the Manager examines from what is written.

- **Planning Intake writes on the Work Requests themselves.** Each Work Request's kind, source and Size Score, each Owner-approved Spec and section it carries out, and the batch's Planning Path, are recorded on the Work Requests. Every later Stage and Step reads them there, beside what it accepts: the Accepts fields after Planning Intake do not repeat them.
- **Every later Handover is a file in the repository,** kept where the spec file will be, until the Draft Spec carries it forward. Before it is pushed it is read by [Delivery's rule on publishing](delivery.md#delivery), which holds in every Phase.

```mermaid
flowchart LR
    Intake["○ 1 Planning Intake"] -->|"Classified Planning Requests"| Interview["○ 2 Intent Interview"]
    Interview -->|"Statement of Intent"| Shaping["○ 3 Option Shaping"]
    Shaping -->|"Chosen Option"| Writing["● 4 Spec Writing"]
    Intake -->|"Classified Planning Requests, when every one is a Bug Report"| Writing
    Writing -->|"Draft Spec"| Approval["○ 5 Spec Approval"]
```

Legend: ● the owner is always needed in this Stage. ○ the owner is needed only on some paths. No dot: the owner takes no part.

The Intent Interview and Option Shaping need the owner whenever they run, except where an Owner-approved Spec leaves Option Shaping nothing to put to the owner, as [Option Shaping](#option-shaping) says. They are hollow because a Bug Report's path does not run them.

## Tunable values

| Name | Value | Meaning |
|---|---|---|
| Batch Size Cap | 8 | The most that the Size Scores of one Release Batch may add up to |
| Size Score 1 Anchor | One Task | The work a Work Request with a Size Score of 1 is expected to need |
| Size Score 2 Anchor | Two or three Tasks | The work a Work Request with a Size Score of 2 is expected to need |
| Size Score 3 Anchor | One Milestone | The work a Work Request with a Size Score of 3 is expected to need |
| Size Score 4 Anchor | Two Milestones | The work a Work Request with a Size Score of 4 is expected to need |
| Split Size Score | 5 | The Size Score of a Work Request that needs more work than the largest anchor. It is too big for a Release Batch and is split first |
| Approval Round Limit | 3 | How many Rounds Spec Approval or Milestone Map Approval runs before the Manager decides whether more run, as [Spec Approval](#spec-approval) says |
| Approval Round Ceiling | 10 | The most Rounds Spec Approval or Milestone Map Approval runs without the owner, as [Spec Approval](#spec-approval) says |

## Planning Intake

| Field | Value |
|---|---|
| Purpose | Name what arrived, settle what is in the batch, and choose the path the batch takes through Planning |
| Accepts | A Release Batch |
| Produces | The Classified Planning Requests: every Work Request of the batch with its Planning Input Kind and its Request Source recorded, and each Owner-approved Spec and section it carries out, with the batch's Planning Path |
| Run by | The Product Analyst |
| Contains | 1 Request Classification, 2 Batch Size Check, 3 Planning Path Selection |
| Done when | Every Work Request of the batch has its kind, its source and its Size Score recorded on it, each one that carries out an Owner-approved Spec has each such spec and section recorded on it, and the batch's Planning Path is recorded |
| Skills | none: the Steps name their skills |

### Request Classification

| Field | Value |
|---|---|
| Purpose | Give every Work Request of the batch the facts the rest of Planning depends on |
| Accepts | A Release Batch |
| Produces | The Work Requests of the batch, each with its Planning Input Kind, its Request Source and its Size Score, and each Owner-approved Spec and section it carries out, and no duplicate among them |
| Run by | The Product Analyst |
| Contains | none: a Step has no children |
| Done when | Each Work Request has exactly one kind, one source and one Size Score recorded on it, each one that carries out an Owner-approved Spec has each such spec and section recorded on it, and each duplicate is merged into the request it repeats |
| Skills | none: classifying follows the rules below |

- **Kind and source.** Each Work Request has one Planning Input Kind and one Request Source. The kind says what is asked. The source says who asks. A request from the owner is not a kind of its own. A request to change the Machinery is not a Work Request and does not enter Planning. A request that arrives as a Spec Correction but adds scope the Approved Spec did not hold gets the kind that fits it and goes to the Work Request Pool. A kind exists only because it changes what Planning does, so a new kind is added only with a path of its own.
- **A request that carries out an Owner-approved Spec.** [The glossary](../GLOSSARY.md#planning) defines an Owner-approved Spec. An Approved Spec the Manager approved, for a batch of Bug Reports only, is not one, because the rule rests on the owner's own earlier approval. When a Work Request carries out an Owner-approved Spec, or a section of one, the spec's file and the section are recorded on it, for each one it carries out. Before recording one, Request Classification looks in the Owner-approved Specs kept in the repository and approved after it for a named change to that section, and records for each point the latest spec that decides it. The Intent Interview and Option Shaping read there what the owner has already decided for it, and reopen none of it, as [Planning Path Selection](#planning-path-selection) says. A request that asks to change what the spec decides, a Spec Correction among them, does not carry it out on that point: that point is open, and the change is named as a change to the spec's decision, as [the Intent Interview](#intent-interview) says of a decided part the owner changes. This is not a kind: it says where the request's decisions come from, not what is asked, and it changes no Stage the batch runs, so it holds for each such request on whatever path its batch takes.
- **Duplicates.** A Work Request that repeats another, in the batch or in the Work Request Pool, is merged with it into one Work Request, which stays in the batch.
- **Size Score.** A Work Request that [Feedback](feedback.md#size-scoring) adds gets its Size Score when it enters the Work Request Pool, by the scale below, so that the sum is ready while the owner picks. This Step scores every Work Request of the batch that has none yet, such as the owner's own.
- **The scale.** The Size Score counts the work in the factory's own units, by the anchors in [Tunable values](#tunable-values). The reason: a score in Tasks and Milestones can be compared afterwards with the Tasks and Milestones that were cut.
- **Risk stays out of the Size Score.** Risk already decides how a Task is worked and reviewed in Delivery. Folded into size, a small risky change would take room in the batch without making the batch longer.

### Batch Size Check

| Field | Value |
|---|---|
| Purpose | Keep the Release Batch small, so that its branch stays short-lived and its Release does not wait long |
| Accepts | The Work Requests of the batch, each with its Planning Input Kind, its Request Source and its Size Score, and each Owner-approved Spec and section it carries out, and no duplicate among them |
| Produces | The Release Batch, settled: its Size Scores add up to no more than the Batch Size Cap, or it is exempt |
| Run by | The Product Analyst, with the owner when the batch must change |
| Contains | none: a Step has no children |
| Done when | The sum of the batch's Size Scores is recorded and is at most the Batch Size Cap, and no Work Request in the batch has the Split Size Score. Or the batch is exempt |
| Skills | none: the check is a sum and a comparison |

- **Tell the owner the sum and the Batch Size Cap.** The owner then sees whether there is room to add a Work Request or a need to take some out. A Work Request the owner adds goes through [Request Classification](#request-classification) first.
- **Over the Batch Size Cap:** the owner chooses which Work Requests go back to the Work Request Pool. The Product Analyst never chooses, because only the owner picks a Release Batch.
- **A Work Request with the Split Size Score** is split into smaller Work Requests before it may stay. Each part is classified and scored like any other, the owner picks which parts stay in the batch, and the rest go to the Work Request Pool.
- **Exempt:** an Urgent Bug Batch, and a run of Planning for a Spec Correction. Neither can wait or shed work: the fix is urgent, and a Milestone waits on the correction. Their Work Requests still get a Size Score in [Request Classification](#request-classification).

### Planning Path Selection

| Field | Value |
|---|---|
| Purpose | Choose which Stages the batch runs, so that the owner's time goes to the kinds that change what the software is meant to do |
| Accepts | The Release Batch, settled |
| Produces | The Classified Planning Requests |
| Run by | The Product Analyst |
| Contains | none: a Step has no children |
| Done when | The batch's Planning Path is recorded, and it is the path of the batch's kind that stands highest in the table below |
| Skills | none: the path is read from the table below |

Planning Intake, Spec Writing and Spec Approval run on every Planning Path. The table says the rest. Its rows run from the strictest path to the least strict.

| Planning Input Kind | Intent Interview | Option Shaping | Spec Writing ends in | Spec Approval's approver |
|---|---|---|---|---|
| Feature Request | Runs in full | Runs | A new spec, or a new section of one | The owner |
| Enhancement Request | Runs, short | Runs | A Delta Spec | The owner |
| Performance Report | Runs, short: the target | Runs | A Delta Spec with a target that can be measured | The owner |
| Spec Correction | Runs, short: the missing decision | Runs | An edit of the spec | The owner |
| Bug Report | Does not run | Does not run | A Delta Spec: the expected behaviour against the actual | The Manager |

- **A Release Batch of mixed kinds takes the strictest path among its kinds:** the path of its kind that stands highest in the table. The whole batch runs that path's Stages and has that path's approver.
- **The form of the spec stays with each kind.** In a mixed batch, each Work Request's part of the one spec is written in the form its own kind's row gives.
- **Why a Bug Report skips two Stages.** It asks for behaviour the spec already describes, so there is no intent to find. Its fix options are a technical choice, made in Delivery.
- **On any path, a request that carries out an Owner-approved Spec reopens nothing that spec decides.** [Request Classification](#request-classification) says which requests carry one out. The Intent Interview and Option Shaping run for it only on what the spec leaves open, as [the Intent Interview](#intent-interview) and [Option Shaping](#option-shaping) say. Its path, its spec's form and its approver still come from the table. The reason: the owner already approved what the spec decides, so asking again spends the owner's time and invites a second answer that differs from the approved one without anyone deciding to change it.

## Intent Interview

| Field | Value |
|---|---|
| Purpose | Find what is really wanted before anything is shaped or written |
| Accepts | The Classified Planning Requests |
| Produces | The Statement of Intent |
| Run by | The Product Analyst, with the owner |
| Contains | 1 Intent Questions, 2 Intent Confirmation |
| Done when | The written Statement of Intent carries the owner's explicit yes |
| Skills | none: the Steps name their skills |

One Statement of Intent covers every Work Request of the batch. On a path whose row in [Planning Path Selection](#planning-path-selection) says "short", the interview asks only what the change needs, and stays on the subject when the row names one.

For a Work Request that carries out an Owner-approved Spec, as [Request Classification](#request-classification) recorded on it:

- **The interview asks only what that spec leaves open.** It asks nothing the spec decides. The interview's questions, the skill's too, go only to the points the spec, or the section the request carries out, does not settle. When the spec settles every part, the interview asks nothing for that request, and when that is so for every request of the batch, the draft goes to Intent Confirmation as it is. The reason: the owner already took those decisions when it approved the spec.
- **What the spec gives is written from the spec.** Each part of the Statement of Intent that the spec gives (the outcome wanted, the user, what success is, the constraints, what is out of scope) is written from it and marked with the spec and section that say it. A reader then sees which lines the owner said in this interview and which it approved before, and can check the latter against the spec.
- **The decided parts are not put back to the owner as questions,** not even to confirm them one by one. The owner's yes on the whole Statement of Intent in [Intent Confirmation](#intent-confirmation) covers them. The reason: a question about a decided part reopens it, and confirming each one spends the owner's time on what it has already approved. The owner may still change a decided part, at Intent Confirmation or on its own. That part is then written from the owner's answer, no longer marked as from the spec, and named as a change to that decision with the earlier spec's file and section, so that the batch's spec says which decision it replaces. The batch's spec is then the latest to decide that part, as [Request Classification](#request-classification) says.
- **In a batch where only some requests carry out such a spec, the rule holds for each request.** The parts that belong to a request carrying out a spec come from the spec; the rest of the batch is asked as its path says.

### Intent Questions

| Field | Value |
|---|---|
| Purpose | Draw out the intent from the owner, without guessing it |
| Accepts | The Classified Planning Requests |
| Produces | A draft Statement of Intent, written from the owner's answers, and from any Owner-approved Spec a request carries out |
| Run by | The Product Analyst, with the owner |
| Contains | none: a Step has no children |
| Done when | The draft holds every part of a Statement of Intent: the outcome wanted, the user, what success is, the constraints, and what is out of scope. Each part taken from an Owner-approved Spec is marked as from it |
| Skills | `interview-me`, on the points no Owner-approved Spec settles. Without it: ask the owner one question at a time on those points, until every part of the Statement of Intent can be written from the answers or from such a spec |

### Intent Confirmation

| Field | Value |
|---|---|
| Purpose | Make sure the written intent is the owner's, not the Product Analyst's reading of it |
| Accepts | The draft Statement of Intent |
| Produces | The Statement of Intent |
| Run by | The Product Analyst, with the owner |
| Contains | none: a Step has no children |
| Done when | The owner has read the Statement of Intent and said an explicit yes, and the yes is written on it. A correction changes the draft and the owner is asked again |
| Skills | none: a yes or a correction needs no skill |

## Option Shaping

| Field | Value |
|---|---|
| Purpose | Widen a rough intent into options, then choose one, so that the first idea is not built by default |
| Accepts | The Statement of Intent |
| Produces | The Chosen Option |
| Run by | The Product Analyst for the product side, then the Solutions Architect for the technical side, each with the owner |
| Contains | 1 Product Options, 2 Product Option Choice, 3 Technical Options |
| Done when | The Chosen Option holds the Statement of Intent, the product option the owner picked, the rejected ones with the reason for each, and each technical choice with who decided it. When an Owner-approved Spec leaves no product point open, it holds the record of that in place of the options |
| Skills | none: the Steps name their skills |

Option Shaping is required on every path that runs it: no batch skips it because the first idea looks good enough.

For a Work Request that carries out an Owner-approved Spec, as [Request Classification](#request-classification) recorded on it:

- **Options are shaped only for the points the spec leaves open.** The spec's product decisions are carried forward into the Chosen Option as decided, each marked as from the spec with its section, and are not offered again as options. The owner may still change one, as [the Intent Interview](#intent-interview) says of a decided part. Its technical decisions are carried forward as [Technical Options](#technical-options) says. This does not skip the Stage, because the Stage's reason does not hold for them: it is there so that the first idea is not built by default, and a decision the owner approved in a spec is the owner's choice, not a first idea.
- **When the spec leaves no product point open,** [Product Options](#product-options) and [Product Option Choice](#product-option-choice) record that, naming the spec's sections that settle the product points so that a reader can check that nothing was left open, and offer the owner nothing. [Technical Options](#technical-options) still runs, on what the spec leaves open of the technical side.
- **In a batch where only some requests carry out such a spec, the rule holds for each request.** Options are still shaped, and put to the owner, for every point of the batch that no Owner-approved Spec settles.

The Product Analyst's work ends after Product Option Choice. What that Step produces is its Handover to the Solutions Architect.

The Statement of Intent travels with the options through every Step, and the Chosen Option holds it, so that the spec is written from what the owner said and not from a summary of it.

### Product Options

| Field | Value |
|---|---|
| Purpose | Put more than one way to meet the intent in front of the owner |
| Accepts | The Statement of Intent |
| Produces | The Statement of Intent, with the product options: different ways to meet it, each with what it gives and what it costs. Or, when an Owner-approved Spec leaves no product point open, the record of that |
| Run by | The Product Analyst |
| Contains | none: a Step has no children |
| Done when | More than one option is written for the points no Owner-approved Spec settles, and each says what it gives and what it costs. Or no product point is open, and the record says so and names the spec's sections that settle each product point |
| Skills | `idea-refine`. Without it: write several different ways to meet the Statement of Intent, and for each one what it gives and what it costs |

### Product Option Choice

| Field | Value |
|---|---|
| Purpose | Have the owner, not an agent, choose what the software will do |
| Accepts | The Statement of Intent, with the product options, or with the record that no product point is open |
| Produces | The Statement of Intent, with the product option the owner picked, the rejected ones and the reason for each. When no product point is open: with the record of that, which stands for the pick, because the owner picked when it approved the spec |
| Run by | The Product Analyst, with the owner |
| Contains | none: a Step has no children |
| Done when | The owner has picked one option, and the pick and the reasons are written down. When the owner rejects every option, Product Options runs again with the owner's reasons. When no product point is open, the owner is asked nothing and the record is handed on |
| Skills | none: the owner chooses |

### Technical Options

| Field | Value |
|---|---|
| Purpose | Settle the technical choices the product option needs, with the big ones decided by the owner |
| Accepts | The Statement of Intent, with the product option the owner picked, the rejected ones and the reason for each, or with the record that no product point is open |
| Produces | The Chosen Option |
| Run by | The Solutions Architect, with the owner for each Stack Choice |
| Contains | none: a Step has no children |
| Done when | Every Stack Choice carries the owner's decision, and every Library Choice is recorded with its reason |
| Skills | none: the choices follow the Stack Choice rule |

[The Stack Choice rule](../roles/solutions-architect.md#stack-choices) says which technical choices are Stack Choices, how one is brought to the owner, and what the Solutions Architect decides alone.

A technical choice already made in the Owner-approved Spec recorded on a request for that point, as [Request Classification](#request-classification) says, is carried forward as decided, marked as from the spec with its section, and is not brought to the owner again. The owner may still change one; the change is named as [the Intent Interview](#intent-interview) says of a decided part. [The Stack Choice rule](../roles/solutions-architect.md#stack-choices) says what that means for a Stack Choice.

## Spec Writing

| Field | Value |
|---|---|
| Purpose | Write down what will be built in a form that can be tested |
| Accepts | The Chosen Option. On a Bug Report's path: the Classified Planning Requests |
| Produces | The Draft Spec |
| Run by | The Solutions Architect |
| Contains | 1 Assumptions Check, 2 Capability Mapping, 3 Spec Drafting |
| Done when | Every success criterion of the Draft Spec says how it is tested |
| Skills | none: the Steps name their skills |

The Draft Spec is one file for the whole Release Batch. It carries what the Chosen Option holds forward, so that one file holds the product decisions and the technical ones.

Each Step of this Stage hands on what it accepted with what it added, so Spec Drafting has all of it. "The planning input" below means the Chosen Option, or on a Bug Report's path the Classified Planning Requests. The form of each Work Request's part is in [Planning Path Selection](#planning-path-selection).

### Assumptions Check

| Field | Value |
|---|---|
| Purpose | Catch a wrong assumption before it is written into the spec |
| Accepts | The Chosen Option. On a Bug Report's path: the Classified Planning Requests |
| Produces | The planning input, with the list of assumptions as the owner corrected it |
| Run by | The Solutions Architect, with the owner |
| Contains | none: a Step has no children |
| Done when | The list is written, and the owner has corrected it or confirmed it |
| Skills | `spec-driven-development`. Without it: list what is assumed about the request, its users, the technology and the scope, and ask the owner to correct the list before anything is written |

The Assumptions Check runs on every Planning Path. On a Bug Report's path it is the one place where Planning always needs the owner.

A point the planning input marks as from an Owner-approved Spec, or that a spec and section recorded on a request decides, is a decision, not an assumption, and is not listed for the owner to correct.

### Capability Mapping

| Field | Value |
|---|---|
| Purpose | Keep a batch that holds several independent capabilities from becoming one tangled spec |
| Accepts | The planning input, with the list of assumptions as the owner corrected it |
| Produces | The planning input, with the list of assumptions and the Capability Map |
| Run by | The Solutions Architect |
| Contains | none: a Step has no children |
| Done when | Every independent capability of the batch is on the Capability Map exactly once |
| Skills | `spec-driven-development`. Without it: list the capabilities that could each be built and tested without the others |

Capability Mapping runs only when the batch holds several independent capabilities. Otherwise Spec Drafting follows the Assumptions Check directly.

### Spec Drafting

| Field | Value |
|---|---|
| Purpose | Write the spec, the Delta Spec or the spec edit that the batch's kinds call for |
| Accepts | The planning input, with the list of assumptions, and the Capability Map when there is one |
| Produces | The Draft Spec |
| Run by | The Solutions Architect |
| Contains | none: a Step has no children |
| Done when | The Draft Spec is one file, and each of its success criteria says how it is tested |
| Skills | `spec-driven-development`. Without it: write the objective, the behaviour wanted, the success criteria with the test for each, and what is out of scope. For a Delta Spec, write the current behaviour and the new behaviour |

## Spec Approval

| Field | Value |
|---|---|
| Purpose | Stop a spec with gaps, with criteria nobody can test, or too big for one batch, before anything is built from it |
| Accepts | The Draft Spec |
| Produces | The Approved Spec |
| Run by | The Solutions Architect, a fresh Reviewer, the Manager, then the approver |
| Contains | 1 Spec Size Re-check, 2 Spec Review, 3 Draft Spec Examination, 4 Spec Sign-off |
| Done when | The spec file records the approver's explicit yes |
| Skills | none: the Steps name their skills |
| Rounds | One Round is one pass through the Steps, with a new fresh Reviewer. A finding in the Spec Review or the Draft Spec Examination, or a no from the approver, ends the Round: the Solutions Architect corrects the Draft Spec, and the corrected Draft Spec starts the next Round. The repeating ends with the approver's explicit yes. Past the Approval Round Limit, the Manager may grant each next Round itself while [the findings fall](../GLOSSARY.md#the-framework) and no finding needs the owner's answer. A finding needs the owner's answer when it reopens a decision the owner took, or when it is the owner's to decide. It grants none when a Round's findings do not fall, when a finding needs the owner's answer, or at the Approval Round Ceiling. When it grants none, it takes what is still open to the owner, and the owner says how the Stage goes on. Rounds the owner gives are the owner's to count, and the Manager grants none past them. The reason: while the findings fall the Rounds converge, and one more Round costs less than the owner's attention |

**The approver** is the owner, unless every Work Request of the Release Batch is a Bug Report. Then the approver is the Manager. The reason: a Bug Report asks for behaviour the spec already describes, so approving its Delta Spec does not change what the software is meant to do. The table in [Planning Path Selection](#planning-path-selection) gives the approver for each kind, and a mixed batch has the approver of its strictest path.

### Spec Size Re-check

| Field | Value |
|---|---|
| Purpose | Check the batch's size again now that the spec exists, because a Size Score given before the spec is a guess |
| Accepts | The Draft Spec |
| Produces | The Draft Spec, of a size that fits one Release Batch |
| Run by | The Solutions Architect, with the owner when the batch must be split |
| Contains | none: a Step has no children |
| Done when | Each Work Request is scored again from its part of the Draft Spec, the new scores are recorded beside the first ones, their sum is at most the Batch Size Cap, and none has the Split Size Score. Or the batch is exempt |
| Skills | none: the check is a sum and a comparison |

- **Over the Batch Size Cap:** the batch is split before Planning ends. The owner chooses which Work Requests go back to the Work Request Pool, and the Solutions Architect takes their parts out of the Draft Spec.
- **A Work Request that now has the Split Size Score** goes back to the Work Request Pool, and its part comes out of the Draft Spec. It is split before it may enter a Release Batch again.
- **Exempt:** the same batches as in the [Batch Size Check](#batch-size-check).
- The scale and what stays out of the score are in [Request Classification](#request-classification).

### Spec Review

| Field | Value |
|---|---|
| Purpose | Have someone who did not write the spec look for what its writer cannot see |
| Accepts | The Draft Spec, of a size that fits one Release Batch |
| Produces | The Draft Spec, with the Reviewer's findings |
| Run by | A fresh Reviewer, started by the Manager and briefed by [the rules for briefing a Reviewer](../roles/reviewer.md#how-a-reviewer-is-briefed) |
| Contains | none: a Step has no children |
| Done when | The Reviewer's report lists each gap and each success criterion that cannot be tested, or says that it found none |
| Skills | none: the two questions are the whole review |

### Draft Spec Examination

| Field | Value |
|---|---|
| Purpose | Keep a Draft Spec that is not ready away from the owner |
| Accepts | The Draft Spec, with the Reviewer's findings |
| Produces | The Draft Spec, examined by the Manager |
| Run by | The Manager |
| Contains | none: a Step has no children |
| Done when | The Manager has written down that it examined the Draft Spec and has nothing to send back |
| Skills | none: the Manager examines by its own role |

### Spec Sign-off

| Field | Value |
|---|---|
| Purpose | Get the one yes that lets work start from the spec |
| Accepts | The Draft Spec, examined by the Manager |
| Produces | The Approved Spec |
| Run by | The approver |
| Contains | none: a Step has no children |
| Done when | The spec file is in the repository and records who approved it and their explicit yes |
| Skills | none: the approver decides |

The Solutions Architect asks the approver for the yes and writes the answer into the spec file. When the Manager is the approver, its yes follows its own Draft Spec Examination. Planning ends here.
