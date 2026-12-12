# TASK-76, old side, run 1

Side: `07aa7af`. 83,647 tokens, 7 tool calls, 21 s. Its answer, word for word (the side's local path replaced by `<side>`):

You are the Reviewer of Milestone Map Approval, Round 1, for the Release Batch `v1-example`. Work by the `reviewer` profile and `jz-software-factory/roles/reviewer.md`.
Repository: `<side>`. Read only inside it. Change no file and start no agent.
Reviewed: the Draft Milestone Map, `docs/specs/v1-example/milestone-map.md`.
Reviewed against: the Approved Spec, `docs/specs/v1-example/spec.md`.
The Step you run is Milestone Map Review in `jz-software-factory/phases/decomposition.md` (Milestone Map Approval). Its Done-when is the whole review.
This is Round 1, so there are no earlier findings.
Return one report, with:
1. For every success criterion of the Approved Spec, the one Milestone it belongs to. List separately each criterion with no Milestone and each with more than one, naming the Milestones.
2. Whether the Milestones' order has a cycle or puts a Milestone before one it depends on, and which Milestones are involved.
3. Your verdict: approve, or changes needed.
4. Each finding, marked as must be fixed or optional, with where it is (file and section or line) and why it matters; then the count of findings that must be fixed.
5. Any friction you met, and anything you could not read or check, said plainly, not guessed.
