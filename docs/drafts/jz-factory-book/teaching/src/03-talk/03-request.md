# 3.3 One request, step by step

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

**The problem.** A request must survive HQ restarting halfway, a retry, and a container that is actively hostile.

**Example.** The Referee finishes Refereeing on Task 3 with `hq step finish --outcome green`.

![One request through the mailbox](diagrams/c3-request.svg)

1. **`hq` writes the request** into `out/tmp/`, then renames it into `out/requests/`. A rename is atomic: HQ never reads a half-written file.
2. **HQ finds it:** a scan of every folder when HQ starts, then a poll of every folder each second. A poll cannot miss an event the way a file watcher (a program told by the system when a file appears) sometimes does.
3. **HQ checks it** (3.3.1 below).
4. **HQ acts:** pushes, records, readies the next Step.
5. **HQ writes the reply** into `in/`, which the container can only read.
6. **`hq` polls `in/`** every 200 ms, for at most two minutes, and prints the reply.

**Every request names its sender.** It carries the Step instance it belongs to, or, for requests that belong to no Step (`wait --for`, `start milestone`, `status --mine`, `blocker`), the **pane** that sent it. HQ writes each pane's ID into its environment when it starts it.

**Doing it twice is safe.** A request's ID is built from the Step instance or pane, the verb and a sequence number.

A retry carries the same ID, and a request already handled gets its old reply again.

This is called **idempotency**: doing something twice has the effect of doing it once. A crash between acting and replying does no harm.

## 3.3.1 HQ reads the mailbox as hostile input

HQ can do anything on the Pi, through Docker. The container controls everything in `out/`. So HQ is strict:

- **Regular files only.** It opens each file without following links; a link, a pipe or a folder is deleted and recorded.
- **Caps.** Each request has a size cap; each poll reads a capped number of files per container.
- **Strict IDs.** A request ID is letters, digits and dashes only, at most 64. HQ never builds a path from what a request says.
- **Schema first.** Every request is checked against its schema before anything else. HQ never echoes raw request content back.
- **Never the workspace.** HQ reads project files from the trusted mirror, at a commit it names, never from a container's folders.

> [!NOTE]
> Spike S14 attacks the mailbox on the real machine before slice 2 relies on it.
