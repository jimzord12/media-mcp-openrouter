# 2.8 📚 The know-how: what agents read

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

These components run nothing by themselves. They are **files** that tell agents what to do and how.

HQ reads them and assembles, for each Step, a **context pack** for the agent.

![How know-how becomes a context pack](diagrams/knowhow.svg)

| Component | What it holds | Lives | Example |
|---|---|---|---|
| **Factory package** | Everything below, plus HQ, both CLIs and the Web App, versioned together | npm; on the Pi and in the worker image | `jzf upgrade` installs a new version; it applies from the next Milestone |
| **Company Protocol** | The roles, what each may do, and the separations between them | `protocols/company/` | "The Tester never sees the code"; "the Manager examines the Team lead's work" |
| **Playbook** | Every Phase, Stage and Step: who does it, its inputs and outputs, its allowed outcomes. HQ reads it as a graph to know which Step comes next | `playbooks/default/` | After Refereeing ends `red-tester`, the graph says: Refereeing Fixes by the Tester |
| **Skills** | How to do one kind of work well, in the Agent Skills format (`SKILL.md`). A context pack carries at most one per Step | The factory package, pinned copies | Code Writing gets the test-driven development skill |
| **Golden path** | The one proven stack, with its **project template** (forked from blur-stack), conventions and Provider Notes | `golden-paths/next-hono/`, with its own version | Every product starts as Next.js + Hono + Drizzle + Better Auth on Vercel and Neon |

> [!TIP]
> **Protocol versus Playbook, in a kitchen** (D64).
>
> The protocol is the **brigade**: the head chef approves every dish; a line cook never approves their own.
>
> The Playbook is the **recipe book**: burger, prep, grill, the chef checks, plate.
>
> A new cuisine is a new Playbook with the same brigade.

> [!WARNING]
> **Watch out:** the safety guarantees are **not** in these files.
>
> Only the Git keeper pushes, agents hold no secret, agents cannot change CI, `main` is guarded: **HQ enforces all of these**.
>
> So swapping the protocol or the Playbook can never remove them.
