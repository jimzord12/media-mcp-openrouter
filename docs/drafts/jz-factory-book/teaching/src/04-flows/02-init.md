# 4.2 jzf init: from nothing to an interview

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

### The problem

The interview's first Round ends with a push to GitHub. So the whole Git path must exist *before* any agent runs: the repository, HQ's token for it, the mirror.

### The setting

The owner SSHes into the Pi and runs `jzf init finish-line`.

![jzf init, in order](../diagrams/f4-init.d2)

### Step by step

1. **Environment Check and the six Init Questions.** (`jzf init` refuses while another project is active, and names it: version 1 runs one project at a time.) `jzf` checks Node, pnpm, Git, the GitHub CLI, Docker, the pinned worker image, that HQ runs and that Doppler answers.
2. **The repository.** `jzf` creates the private repository with `gh`, pushes the project template to `main`, and creates the branch `plan` from it.
3. **The token.** `jzf` stops and asks the owner to make the repository's **fine-grained token** (a GitHub key limited to this one repository and the permissions named), with the exact name and permissions to use, and put it in Doppler.
4. **`jzf` waits** until HQ can read the token…
5. …and reach the repository with it.
6. **The mirror.** HQ has the Git keeper clone the repository into the project's mirror.
7. **The `main` guard's baseline.** HQ records the commit `main` points to, so it knows where `main` should be.
8. **The control container.** Only now does `jzf` ask HQ for `finish-line-control`.
9. **HQ creates it** on the control login slot. Its start script clones from the mirror; HQ starts the **Interviewer** on `plan`.
10. **The owner attaches** to the container's Herdr (`docker exec … herdr`). The sitting starts.

### Why this order

Each step needs the one before. No token, no mirror. No mirror, no clone in the container. No clone, no Round can be pushed.

### Easy to get wrong

> [!WARNING]
> **The token is part of Init, not of the Owner Setup List** (the owner's to-do list after the interview, 4.3). Without it, the very first Interview Round could not be pushed.

> [!NOTE]
> **HQ starts nothing on its own.** It creates the control container only because `jzf`, the owner's tool, asked. That is the rule "agents decide, HQ executes" seen from the owner's side.

### Still open

> [!NOTE]
> **Open (G2).** Init's own events go into the repository's first commit, since the repository does not exist earlier. Who commits them, and how, is settled in slice 2.

> [!EXAMPLE]
> After `jzf init finish-line`, the Pi has:
>
> - a private GitHub repository for Finish Line, with `main` and `plan`;
> - its token in Doppler, and its mirror;
> - the control container, `finish-line-control`, with the Interviewer waiting for the owner.
