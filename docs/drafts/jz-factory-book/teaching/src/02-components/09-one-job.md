# 2.9 One job, followed through the map

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

### The problem

Each page so far showed one area on its own. A real job crosses them all.

So let's follow one real job through every area, to see the components work together.

### The job

The Implementer of Finish Line's Task 3 (in Milestone M2) has written the code. It finishes its Step, Code Writing.

![One finished Step, followed through the map](../diagrams/onejob.d2)

### Step by step

The numbers match the arrows, top to bottom:

1. The Implementer runs `hq step finish`. `hq` commits the work and writes it as a bundle (one file holding the commits).
2. `hq` puts the request and the bundle into the mailbox's `out/` folder.
3. HQ's poll finds them within a second.
4. HQ checks: is this the right pane, the right Step, and is that Step running?
5. HQ hands the bundle to the Git keeper, through its drop folder.
6. The Git keeper pushes the exact commit HQ named to `m/2` on GitHub.
7. HQ records "step finished" and works out the next Step from the Playbook.
8. HQ writes the reply into the mailbox's `in/` folder: OK, next is Refereeing.
9. The Web App shows, live: Code Writing is done.

### Which areas it crossed

- 📦 **Container:** the Implementer, `hq`, the mailbox.
- 🏠 **Host:** HQ, its database, the Web App.
- 🔐 **Git side:** the Git keeper, the mirror, GitHub.
- 📚 **Know-how:** HQ read the Playbook to know what comes next.

> [!EXAMPLE]
> **Who held a GitHub credential?** Only the Git keeper.
>
> The Implementer pushed Task 3's code without ever holding a token.
