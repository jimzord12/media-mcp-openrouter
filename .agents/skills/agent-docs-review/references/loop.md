# The loop - rounds, lead lenses, stopping

## One round

1. The author finishes the change and, before round one only, runs the author checklist
   (`author-checklist.md`).
2. The author spawns a **fresh** reviewer: a new sub-agent with no context from the authoring
   session, briefed with the inputs `SKILL.md` lists, including every earlier report and the
   disposition of each finding.
3. The reviewer covers all eight lenses (`lenses.md`), leads with the round's two, and returns a
   report in the shape of `report-format.md`.
4. The author fixes every Blocking and Material finding, decides each Minor and Note on merit,
   and writes a disposition for every finding: fixed, declined with the reason, or deferred to
   a named place.

## Lead lenses by round

| Round | Leads with |
|---|---|
| 1 | Principle, not incident; Ownership and single source |
| 2 | The cold walk; Routing and discoverability |
| 3 | Consolidation and fit; Timelessness and legends |
| 4 | Scannability and reader cost; Truth and hygiene |
| 5 | The reviewer's own choice, stated at the top of its report |

Rounds 6 to 9 lead with the pairs of rounds 1 to 4 again; round 10 takes round 5's free choice.

Round one asks whether the change is the right rule in the right place, because everything else
is wasted if it is not. Round two changes the question from producer to consumer: does an agent
that needs this reach it and act correctly. A change that is plainly about one lens (a new
skill is mostly about routing) may swap round one's leads for it; the brief says so, and the swap
carries to round six.

## When to stop

| Outcome | When | Reported as |
|---|---|---|
| Approved | A round's verdict is APPROVED and no fixes are taken after it (otherwise a short round, below) | Done, with the round count |
| Unresolved | Round ten still reports Blocking or Material findings | Not done; the open findings listed at the top of the author's report |

- The loop converges on the absence of Blocking and Material findings, not on a reviewer running
  out of words. A thorough reviewer can always find another Note; Notes and Minors do not keep
  the loop open.
- After round six without APPROVED, the author tells the requester once (the change, the round
  count, the open findings) and carries on. Six rounds usually means the change is in the wrong
  place or the intent is unclear, and the requester may want to step in.
- A reviewer that re-raises a finding an earlier round declined says why it disagrees; otherwise
  it moves on. This stops two reviewers from arguing through the author.
- Fixes taken after an APPROVED verdict get a short round. The author notes the commit each
  round reviewed, gives the reviewer the diff from the approving round's commit to the fixes
  (`git diff <reviewed commit>..HEAD`, saved to a file), and says it is a short round. The
  reviewer reads those fixes and what they touch, leads with The cold walk and Ownership and
  single source, and raises Blocking and Material findings only. A short round that approves
  ends the loop; one that returns findings is followed, after the fixes, by another short round.
  Short rounds count toward the round limit; when the approving round was the last one the limit
  allows, the fixes are not taken. A Minor left untaken, by the author or for that reason, is
  deferred as `report-format.md` defines it, to a named place where it is tracked.

## A planned second round with a new question

For a large deliverable (a new skill, a new protocol, a rewrite of several files), plan two
rounds up front even if round one approves. Round two must change the question, not rerun the
first:

- **Use it as its consumer.** Pick a real task, plan it from the documents alone, then check the
  plan against the project. Gaps appear that no read-through finds.
- **Audit what is being removed.** When the change retires or replaces text, list each claim of
  the old text and say where it now lives or why it was dropped.
- **Check the boundaries.** Read the neighbouring documents (other skills, the glossary, the
  protocols the new text points at) for overlap and contradiction.

## Keeping rounds cheap

The cost to cap is each round's wall-clock, not the number of rounds. Most findings a reviewer
makes could have been found by the author first; the author checklist exists for that. A
document that defines states and procedures is a small program in prose and gets the full loop;
do not discount it because it is "only documentation".

## Several reviewers at once

For a large or high-stakes change, round one may run two or three reviewers in parallel, each
leading with a different lens, and merge their reports into one round. Otherwise one reviewer
per round; more agents is not more quality.

## What the author reports at the end

One table: round, lead lenses, verdict, each Blocking and Material finding and what was done,
each declined Minor and why. Then the final state: approved in round N, or unresolved with the
open findings first.
