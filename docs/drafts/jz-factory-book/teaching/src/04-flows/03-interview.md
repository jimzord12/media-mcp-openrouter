# 4.3 The interview, up to Brief Approval

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

### The problem

The owner's idea lives in the owner's head. A long conversation must turn it into a brief an agent can build from.

It must survive a crash, and the owner leaving halfway.

### The setting

Finish Line's first sitting. The topics include GitHub sign-in, which repositories the app may read, the finish-line checklist, and "only one active project".

![The interview, up to Brief Approval](../diagrams/f4-interview.d2)

### Step by step

1. **One topic per Round.** The Interviewer asks questions, researching on the web as it goes. It also proposes features the idea needs ("what else must be true?").
2. **The owner answers,** and accepts or rejects proposed features in groups.
3. **Each Round ends with a finish.** The Interviewer runs `hq step finish` ([3.3](../03-talk/03-request.md)); the Round's notes are committed and pushed. A crash loses one topic, no more.
4. **Readiness Check** (a machine Step). HQ checks that every item of the Spec Readiness checklist has an answer, including "every accepted feature fits a provider slot the golden path supports" (a **provider slot** is a kind of outside service: host, database, sign-in, LLM). HQ checks only that each item *has* an answer; judging the answers is the agents' and reviewers' job.
5. **Product Brief Writing.** The Interviewer writes the brief, finishes, and asks HQ for a Reviewer (`hq start reviewer`).
6. **HQ starts a fresh Reviewer** in a new pane. Meanwhile the Interviewer drafts the Owner Setup List, so no time is lost.
7. **The Reviewer finishes** with `clean` or `findings`. Review Rounds repeat up to the Round limit; findings still open then are the Interviewer's Open Findings Decision.
8. **Brief Fixes,** then the Interviewer runs `hq step wait owner`: Brief Approval is the owner's.
9. **The owner approves:** `jzf brief approve` in the sitting, or **Approve brief** in Needs you.
10. **HQ records the approval** and starts the **Architect** and the first **Manager**, as one transition.
11. **The Owner Setup List:** everything only the owner can do (accounts, payment methods, the product's Vercel project, secrets). The Interviewer finishes it from the approved brief, says whether to expect a **second sitting** during the walking skeleton, and stops there.

### What happens next, in parallel

- **Planning starts at once.** The Architect writes the spec while the owner works through the setup list.
- **Delivery waits** for Setup Verify. The owner taps **Done, verify** (or runs `jzf setup verify`); a pass records `setup.verified`. Only then may the Manager start a Milestone.

### What it is not

***The interview is not a chat that HQ relays.*** The owner types straight into the Interviewer's pane, so answers never pass through HQ.

> [!WARNING]
> **A feature the golden path cannot serve** (email, payments, file storage) goes into the brief's **Out** section as "needs provider slot X". The owner sees it at Brief Approval, not as a Blocker weeks later. If the core idea itself needs one, the Interviewer says so before the setup list.

### Good to know

> [!TIP]
> **An Interview Round is one running Step for the whole conversation.**
>
> When the owner detaches, or is quiet for 15 minutes, the Interviewer runs `hq step wait owner`. HQ sends a "the Interviewer is waiting" Pushover. The owner's next attach wakes it.

> [!EXAMPLE]
> One Round of Finish Line's sitting covers "only one active project". The Interviewer asks what happens to the others; the owner answers: they are Parked or in the Graveyard, each with a reason.
>
> The Interviewer runs `hq step finish`, and the Round's notes are pushed. A crash during the next topic would lose only that topic.
