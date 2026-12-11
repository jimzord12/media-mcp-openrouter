# Form Check of Repair Milestone 1, pass 2: the report, condensed, with dispositions

Verdict FINDINGS: 1 Material, 5 Minor, 1 Note. Earlier findings: R1-1 fixed (opened R2-3), R1-2 partly fixed (R2-1), R1-3 to R1-7 fixed or taken, R1-8 declined as agreed, R1-9 recorded. (agent-docs-reviewer: 72,713 tokens, 30 tool uses, 158 s)

| Finding | Severity | In short | Disposition |
|---|---|---|---|
| R2-1 | Material | `CONVENTIONS.md:66` "when no install can be used" and `:30` "before the dependencies are installed" give the pinned fallback under different conditions; an agent routed to `:66` by its profile skips the install | Fixed: `:66` says to set the copy up first, and only when it cannot be set up runs the pinned form; `:30` says "when it cannot be set up" |
| R2-2 | Minor | "real, scoped package name": only Biome is scoped; `typescript` installs `tsc` | Fixed: "real package name, scoped where it has one", and the `-p` form |
| R2-3 | Minor | `:30` now makes a Proof Walk's or Examine's scratch copy run the setup checks and the skills restore | Fixed: a scratch copy needs only the dependency installs |
| R2-4 | Minor | link text does not match the bullet's name | Fixed |
| R2-5 | Minor | "the change says so" does not say where | Fixed: the pull request's description |
| R2-6 | Minor | a cloud checkout may start with `skills-lock.json` changed by the script's restore | Not taken: the setup script runs `git checkout -- skills-lock.json` right after its restore (the script is outside the repository, so the Reviewer could not see it) |
| R2-7 | Note | one part's tool on another part's files | Recorded for the Behaviour Check to watch |
