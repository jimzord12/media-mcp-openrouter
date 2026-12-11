# 1.3 Three kinds of words

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

**The problem.** "Factory HQ", "the Manager" and "a Milestone" are all nouns.

But they are very different things, and mixing them is the first source of blur.

The book uses three kinds of words:

| Kind | What it is | Examples | Its chapter |
|---|---|---|---|
| ⚙️ **Component** | A thing that exists and runs: a program, a box, a folder, a service | Factory HQ, a work container, the Git keeper, GitHub | 2 |
| 🎭 **Role** | An AI agent's job, played inside a component | Manager, Team lead, Implementer, Referee | Later, its own |
| 💡 **Concept** | An idea the work is described in. It does not run; it is *about* what runs | Release Batch, Milestone, Phase, Step, Round | This one |

One sentence uses all three:

*"The **Implementer** (role), in **Finish Line's work container** (component), runs **Code Writing on Task 3** (concept)."*

> [!NOTE]
> **Why "component" and not "entity"?** The design method this book borrows from, domain-driven design (DDD: designing software around the words of its subject), already uses "entity".
>
> In DDD an **entity** is anything with an identity that lasts while its details change.
>
> Milestone M2 is an entity in that sense: it stays M2 from start to merge.
>
> So the book keeps "entity" for that meaning, and calls the things that run **components**.

**This chapter is about concepts only.**

Concepts come in two families, and that is the key to this whole chapter:

- **The work:** *what* is built. Next page.
- **The flow:** *how* it is done. The page after.
