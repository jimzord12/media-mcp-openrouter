# Form Check of Repair Milestone 6, pass 2: the report

Reviewer `agent-docs-reviewer`, fresh, on 3af3ed2. Verdict: FINDINGS. Blocking 0, Material 3, Minor 3, Notes 1. Every pass 1 finding checked as fixed (R1-4 but for one Done-when, R2-4). All taken. Condensed by the Team lead.

- **R2-1 (Material)** `solutions-architect.md:28`, `:63-67` and `decision-rights.md:54` send every Stack Choice to the owner, against `planning.md:241`; the exception lives only in the Phase file, while `:239` says the role file owns how a Stack Choice goes to the owner. Fix: the exception in the role file's "How a Stack Choice goes to the owner".
- **R2-2 (Material)** "owner-approved spec" is defined in `planning.md:84`, not the glossary, and the glossary's "a spec the owner approved" is looser. Fix: the term in the glossary's Planning group, used at `:101`; `planning.md:84` points to it.
- **R2-3 (Material)** `planning.md:84`, `:132`: nothing says a request that asks to change what the spec decides, a Spec Correction among them, does not carry it out on that point.
- **R2-4 (Minor)** Planning Intake's Done when (`:68`) does not name the spec and section.
- **R2-5 (Minor)** "mixed batch" at `:153`, `:197` means something other than at `:129-130`.
- **R2-6 (Minor)** `decision-rights.md:25`, `:55` name `docs/V1-SPEC.md` by hand; refer to the Project Choices' row.
- **R2-7 (Note)** the glossary's Option Shaping and Chosen Option do not cover the record that no product point is open.
