# Form Check of Repair Milestone 1, pass 1: the report, condensed, with dispositions

Verdict FINDINGS: 1 Blocking, 2 Material, 3 Minor, 3 Notes. (agent-docs-reviewer: 68,247 tokens, 21 tool uses, 117 s)

| Finding | Severity | In short | Disposition |
|---|---|---|---|
| R1-1 | Blocking | `CONVENTIONS.md:30` "any copy ... an agent works or runs checks in" sets up copies already set up, and contradicts `reviewer.md:67` (never pnpm in a `.review-mutate-*` copy) | Fixed: limited to a copy with no installed dependencies, the mutation runner's copies excluded |
| R1-2 | Material | `:30` "reported as not run, not worked round" against `:66` "the pinned scoped name ... or not at all"; `:66` gives a package spec, not a command | Fixed: one rule; `:30` allows only the pinned form `:66` gives; `:66` gives a full command |
| R1-3 | Material | `:142` no way forward when a source has neither `ref` nor release tag (`wait-what`); "stays pinned" unverified | Fixed: the no-ref case said. Verified by the Team lead: a hand-added `ref` is restored with its source's other entries at that ref, the entry unchanged |
| R1-4 | Minor | esbuild at the root has only package scripts | Fixed |
| R1-5 | Minor | `claude-code.md:67` the directory lacks the version folder and `/bin` | Fixed |
| R1-6 | Minor | "a Friction Report is written" passive; a sub-agent names friction in its report | Fixed: raised as Delivery's rule on friction says |
| R1-7 | Note | "every shell" broader than the mechanism | Taken: every Bash shell |
| R1-8 | Note | `docs/HANDOFF.md:27` and `docs/V1-SPEC.md:126-128` give unpinned `npx` forms | Not taken: out of scope; recorded as still open in the evidence |
| R1-9 | Note | the rule is a bullet under the table; an Engineer may stop at the table | Recorded for the Behaviour Check to watch |
