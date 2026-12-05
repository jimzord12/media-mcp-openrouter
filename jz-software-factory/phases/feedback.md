# Feedback

> **Not in force.** The JZ Software Factory is being written beside [the Company protocol](../../docs/company-protocol/README.md). Until [the Switch](../README.md#the-switch), agents work by the Company protocol and nothing in this file is a rule.

| Field | Value |
|---|---|
| Purpose | Turn what real use of the live version shows into Work Requests the owner can pick from |
| Accepts | The live version, in real use |
| Produces | Work Requests in the Work Request Pool |
| Run by | The [Product Analyst](../roles/product-analyst.md), in a session of its own, outside any Release Batch, started by the owner |
| Contains | 1 Signal Collection, 2 Signal Triage |
| Done when | Every Raw Signal of the run is in the Work Request Pool as a Work Request, merged into a named Work Request, or closed with a reason. Nobody approves |
| Skills | none: the Steps name their skills |

Who runs it and when:

- **The owner starts each run.** The factory sets no schedule.
- **Feedback runs outside any Release Batch,** so the Product Analyst answers to no Manager here. What it sends up goes to the owner, in its own session, as [its role file](../roles/product-analyst.md) says.

What it feeds:

- **Feedback never picks a Release Batch.** The owner does. Feedback only fills the Work Request Pool.
- **The Work Request Pool lives in the project's backlog,** as draft entries, beside the Product Idea Drafts. Each Work Request links back to where its Raw Signal came from. The reason: one pool, in the tool the agents already use. The entries and the signal lists are kept on the main branch. An entry marked there as taken by a Release Batch is no longer in the Work Request Pool: it belongs to that batch.
- **The Product Analyst merges its own records.** It puts the entries and the signal list on the main branch in one pull request, and a Blocker's entry first, in a pull request of its own. It merges each itself, after checking that the diff holds records only, as [Release](release.md#release) says of records that belong to no Release Batch.
- **Friction met in Feedback** becomes a Friction Report in the Machinery Friction Inbox, which the Product Analyst writes itself and puts in the pull request that holds the signal list. The reason: Feedback has no Manager to write it, and the next Batch Branch, cut from the main branch, carries the report into its first Pit Stop.
- **A Blocker goes to the owner at once,** as [Signal Classification](#signal-classification) says. Everything else waits in the Work Request Pool until the owner picks a Release Batch.

How the run is kept:

- **Each run writes one signal list:** a file kept with the project's backlog, named by the time the run collected up to, so that the last run's list is the one whose name sorts last. It holds the time the run collected up to, every Raw Signal of the run, and, after Signal Triage, what became of each. The Steps below write on it in turn, and each Step reads there what the Steps before it wrote.
- **Every Raw Signal on a finished signal list ends in one of three ways.** In the Work Request Pool: it became a Work Request, and the list names its entry. Merged: it repeated a Work Request or another Raw Signal, and the list names which. Closed: it asks for no change to the software, and the list gives the reason. On the way a Raw Signal is marked "new" until it ends, and one that reports a fault may also be marked "not reproduced", which travels with it as its evidence.
- **"Since the last run" means since the time on the last run's signal list.** The first run, which finds no signal list, collects everything that exists.

What Feedback does not do:

- **Feedback does not reply to users.** A reply on a user's issue is a message to someone, and that is the owner's to send. Feedback writes nothing in the project's issue tracker: it does not comment on, label or close a user's issue. When a Raw Signal seems to call for a reply, such as a question, the Product Analyst tells the owner, who decides whether to send one. "Closed with a reason" means closed on the signal list, and nowhere else.
- **No user's data enters the Work Request Pool.** The evidence of a Work Request that reports a fault is its reproduction with synthetic data. A log line is quoted only with anything private or secret taken out.

```mermaid
flowchart LR
    Collection["1 Signal Collection"] -->|"Raw Signals"| Triage["2 Signal Triage"]
```

Legend: ● the owner is always needed in this Stage. ○ the owner is needed only on some paths. No dot: the owner takes no part.

The owner's notes come with the start of the run, and a Blocker's escalation does not wait for the owner's answer, so no Stage of Feedback needs the owner.

## Signal Collection

| Field | Value |
|---|---|
| Purpose | Gather what real use showed since the last run |
| Accepts | The live version, in real use |
| Produces | The Raw Signals of the run, each with its source and a link, on the run's signal list |
| Run by | The Product Analyst |
| Contains | 1 Signal Gathering, 2 Signal Listing |
| Done when | Each of the three sources has been read from the last run's time to the time this run collects up to, and every new Raw Signal is on the run's signal list |
| Skills | none: the Steps name their skills |

### Signal Gathering

| Field | Value |
|---|---|
| Purpose | Read every place where real use leaves a trace, so that nothing it showed is missed |
| Accepts | The live version, in real use, the owner's notes, and the last run's signal list when there is one |
| Produces | The new Raw Signals, each with its source and a link, and the time collected up to |
| Run by | The Product Analyst |
| Contains | none: a Step has no children |
| Done when | Each of the three sources below has been read from the last run's time to the time collected up to |
| Skills | none: the Step reads three sources |

The three sources:

1. **New issues from users** in the project's issue tracker.
2. **Errors in the live service's logs.**
3. **The owner's notes,** which the owner hands over when starting the run. All of them are new.

- **Fix the time collected up to before reading.** It is the moment the Step starts, and every source is read up to it. The reason: a trace that arrives during the run then belongs to the next run, and no trace falls between two runs.
- **The same error many times in the logs is one Raw Signal,** with its count. The reason: one fault is one request, however often it shows.

### Signal Listing

| Field | Value |
|---|---|
| Purpose | Write the run down, so that triage and the next run work from the same record |
| Accepts | The new Raw Signals, each with its source and a link, and the time collected up to |
| Produces | The Raw Signals of the run, each with its source and a link, on the run's signal list |
| Run by | The Product Analyst |
| Contains | none: a Step has no children |
| Done when | The run's signal list exists, records the time collected up to, and holds every new Raw Signal with its source and a link |
| Skills | none: the Step writes one file |

## Signal Triage

| Field | Value |
|---|---|
| Purpose | Turn each Raw Signal into a Work Request the owner can judge at a glance, or say why it is none |
| Accepts | The Raw Signals of the run, each with its source and a link, on the run's signal list |
| Produces | Work Requests in the Work Request Pool |
| Run by | The Product Analyst |
| Contains | 1 Duplicate Check, 2 Bug Reproduction, 3 Signal Classification, 4 Size Scoring, 5 Pool Entry |
| Done when | Every Raw Signal on the signal list is marked as in the Work Request Pool, merged into a named Work Request, or closed with a reason |
| Skills | none: the Steps name their skills |

Each Step of this Stage hands on the signal list with what it added. A Raw Signal marked merged or closed takes no further Step, except that Pool Entry records the merge. Only a Blocker changes the order, as [Signal Classification](#signal-classification) says.

### Duplicate Check

| Field | Value |
|---|---|
| Purpose | Keep one Work Request for one problem, however many times it was reported |
| Accepts | The Raw Signals of the run, each with its source and a link, on the run's signal list |
| Produces | The signal list, with every Raw Signal marked as new or as merged |
| Run by | The Product Analyst |
| Contains | none: a Step has no children |
| Done when | Every Raw Signal is marked as new, or as merged into a named Work Request, of the Work Request Pool or of a Release Batch not yet released, or into a named new Raw Signal of the run |
| Skills | none: the check compares what is reported |

- **A Raw Signal that repeats a Work Request already in the Work Request Pool** is merged into it. The signal list records its link and anything new it shows, and [Pool Entry](#pool-entry) adds them to that Work Request.
- **A Raw Signal that repeats a Work Request of a Release Batch not yet released** is merged into it on the signal list, which keeps its link. Such a Work Request is an entry marked as taken by a batch whose Batch Branch still exists. Nothing is written on that Work Request: the batch is its Manager's, and its fix is already under way. The reason for looking there: a fault is reported again most often while its fix is being built.
- **Raw Signals of the run that repeat each other** become one: one stays new, and the others are merged into it. Its Work Request carries the links of all of them and anything new each shows.

### Bug Reproduction

| Field | Value |
|---|---|
| Purpose | Turn a report of a fault into steps anyone can run, so that the fix starts from evidence and not from a description |
| Accepts | The signal list, with every Raw Signal marked as new or as merged |
| Produces | The signal list, with a reproduction or "not reproduced" for each new Raw Signal that reports a fault |
| Run by | The Product Analyst |
| Contains | none: a Step has no children |
| Done when | Each new Raw Signal that reports a fault has its reproduction recorded, or is marked "not reproduced" with what was tried |
| Skills | `debugging-and-error-recovery`. Without it: follow the reported steps on a local stack with synthetic data until the fault shows, and record the shortest steps that show it |

- **The local stack runs the live version's code:** the version tag the live service runs. After a rollback whose fix is not released, that is not the last version tag on the main branch. The reason: the fault was reported against the live version, which the main branch may be ahead of.
- **Synthetic data only,** never a user's data or account. The reason: no user's data may enter the Work Request Pool, and the reproduction is the evidence that does.
- **A fault that could not be reproduced is not closed for that reason alone.** It goes on, marked "not reproduced", so that the owner still sees it and can judge it.

### Signal Classification

| Field | Value |
|---|---|
| Purpose | Give each new Raw Signal what the owner needs to judge it, or close it |
| Accepts | The signal list, with a reproduction or "not reproduced" for each new Raw Signal that reports a fault |
| Produces | The signal list, with each new Raw Signal's Planning Input Kind, Request Source and Impact, or its reason for closing |
| Run by | The Product Analyst |
| Contains | none: a Step has no children |
| Done when | Each new Raw Signal has exactly one kind, one source and one Impact recorded, or is closed with a reason |
| Skills | none: classifying follows the rules below |

- **Kind:** one of Feature Request, Enhancement Request, Bug Report, Performance Report. [Planning](planning.md#request-classification) says what a kind is. Never Spec Correction, which only Delivery raises.
- **Source:** a Raw Signal from the owner's notes has the owner as its Request Source. Every other Raw Signal has users, through Feedback.
- **Impact:** rated by [the Impact scale](delivery.md#agent-quick-triage).
- **A Blocker goes to the owner at once.** As soon as a Raw Signal is rated Blocker, the Product Analyst finishes that one Raw Signal's triage first, [Size Scoring](#size-scoring) and [Pool Entry](#pool-entry), so that it is in the Work Request Pool. It then tells the owner, in its own session, as an escalation with the Work Request, and goes on with the rest. It does not wait for the owner's answer. The reason: a Blocker cannot wait for the owner's next pick, and only the owner can pick the Release Batch that fixes it.
- **Closed with a reason:** a Raw Signal that asks for no change to the software, such as a question, or a fault already fixed in the live version. A question that seems to call for a reply is told to the owner, as [the rule on replies](#feedback) says. The Raw Signals merged into a closed one are closed with it, for the same reason.
- **A request to change the Machinery** is not a Work Request either. It is closed with that reason and told to the owner, in the Product Analyst's session. The reason: Feedback has no path for it, and the Machinery is changed only by the owner's decision.

### Size Scoring

| Field | Value |
|---|---|
| Purpose | Score each request as it enters the Work Request Pool, so that the sum is ready the moment the owner picks a Release Batch |
| Accepts | The signal list, with each new Raw Signal's Planning Input Kind, Request Source and Impact, or its reason for closing |
| Produces | The signal list, with a Size Score for each new Raw Signal that is not closed |
| Run by | The Product Analyst |
| Contains | none: a Step has no children |
| Done when | Each new Raw Signal that is not closed has one Size Score |
| Skills | none: the score follows Planning's scale |

- **The scale is Planning's.** [Planning](planning.md#request-classification) gives the scale and the rule that risk stays out of it, and [its Tunable values](planning.md#tunable-values) give the anchors.
- **A request scored with the Split Size Score,** a Tunable Value of Planning, still enters the Work Request Pool. It is split when the owner picks it, as [Planning's check of the batch's size](planning.md#batch-size-check) says.

### Pool Entry

| Field | Value |
|---|---|
| Purpose | Put each request where the owner picks from, with everything needed to judge it |
| Accepts | The signal list, with a Size Score for each new Raw Signal that is not closed |
| Produces | Work Requests in the Work Request Pool |
| Run by | The Product Analyst |
| Contains | none: a Step has no children |
| Done when | Each new Raw Signal that is not closed is a draft entry in the project's backlog with its kind, its source, its Impact, its Size Score, its evidence and the link back, and with the links of the Raw Signals merged into it. Each Raw Signal merged into a Work Request already in the Work Request Pool has its link, and anything new it shows, added to that Work Request. One merged into a Work Request of a Release Batch not yet released is recorded on the signal list only. The signal list says, for every Raw Signal, whether it is in the Work Request Pool, merged into a named Work Request, or closed with a reason. The Product Analyst has merged the entries and the signal list into the main branch, by [the rule on its own records](#feedback) |
| Skills | none: the Step writes draft entries |

The evidence is the reproduction, or "not reproduced" with what was tried. A Raw Signal that reports no fault has its own description as its evidence, with anything private or secret taken out.
