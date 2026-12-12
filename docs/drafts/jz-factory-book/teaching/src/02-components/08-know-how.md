# 2.8 📚 The know-how: what agents read

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

### The problem

An agent starts each Step knowing nothing about the factory: not its role, not the next Step, not how to build.

So the factory keeps that know-how in **files**, and HQ hands each agent the part it needs: for each Step, a **context pack** (everything one agent needs for one Step).

![How know-how becomes a context pack](../diagrams/knowhow.d2)

### The five components

| Component | What it holds | Lives | Example |
|---|---|---|---|
| **Factory package** | Everything below, plus HQ, both CLIs and the Web App, versioned together | npm; on the Pi and in the worker image | `jzf upgrade` installs a new version; it applies from the next Milestone |
| **Company Protocol** | The roles, what each may do, and the separations between them | `protocols/company/` | "The Tester never sees the code"; "the Manager examines the Team lead's work" |
| **Playbook** | Every Phase, Stage and Step: who does it, its inputs and outputs, its allowed outcomes. HQ reads it as a graph to know which Step comes next | `playbooks/default/` | After Refereeing ends `red-tester`, the graph says: Refereeing Fixes by the Tester |
| **Skills** | How to do one kind of work well, in the Agent Skills format (`SKILL.md`). A context pack carries at most one per Step | The factory package, pinned copies | Code Writing gets the test-driven development skill |
| **Golden path** | The one proven stack, with its **project template** (forked from blur-stack), conventions and Provider Notes | `golden-paths/next-hono/`, with its own version | Every product starts as Next.js + Hono + Drizzle + Better Auth on Vercel and Neon |

### What it is not

The Company Protocol, the Playbook, the skills and the golden path **run nothing by themselves**. They are data: HQ and the agents read them. (The factory package that carries them also carries HQ and the two command-line tools, which do run.)

> [!WARNING]
> **Watch out:** the safety guarantees are **not** in these files.
>
> Only the Git keeper pushes, agents hold no secret, agents cannot change CI, `main` is guarded: **HQ enforces all of these**.
>
> So swapping the protocol or the Playbook can never remove them.

### Good to know

> [!TIP]
> **Protocol versus Playbook, in a kitchen** (D64).
>
> The protocol is the **brigade**: the head chef approves every dish; a line cook never approves their own.
>
> The Playbook is the **recipe book**: burger, prep, grill, the chef checks, plate.
>
> A new cuisine is a new Playbook with the same brigade.

> [!EXAMPLE]
> The context pack for Task 3's Code Writing holds: the Implementer's role and its separations (from the Company Protocol), the Code Writing Step (from the Playbook), the test-driven development skill, the golden path's conventions, and what Finish Line's repository says about Task 3.
