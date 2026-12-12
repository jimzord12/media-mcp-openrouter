# 3.5 The Run and the machine

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

### The problem

The Run decides *what* should happen next. Only the Runtime can make it happen: a container, a pane, a prompt.

And the machine's own signals (a crash, a limit screen) must reach the Run in the Run's words.

### Run → Runtime: please start, please wake me

| What crosses | Example | HQ does |
|---|---|---|
| A start | `hq start milestone M2`, `hq start engineer implementer --task 3`, `hq start reviewer`, `hq start architect --change <ref>` | Checks the rules (the role may, dependencies met, caps, a free login slot, disk), then creates the container or the pane |
| A stop | `hq stop` | Stops an Engineer's pane |
| A wait | `hq wait --for step.ready` | Registers the interest and returns at once; the agent ends its turn |
| A restore | After a reboot | Recreates open containers, then prompts each standing role: "run `hq status --mine`" |

### How a waiting agent hears back

An agent cannot hold a command open for hours. So it registers what it waits for, and ends its turn.

When that event is recorded (a Step ready, an escalation, `setup.verified`, a Blocker answered, a Milestone merged), HQ types a prompt into the agent's pane through Herdr.

### Runtime → Run: what the machine saw, translated

| The machine saw | The Run hears | Example |
|---|---|---|
| Docker: container killed for lack of memory | The running Step instance's attempt ends; it reruns (or `failed (resource)` at the second kill) | Had Task 3's Code Writing been killed for lack of memory, it would rerun as attempt 2 of the same instance |
| Herdr: a pane shows the plan's limit screen | `step.waiting`, reason `usage-limit`, until the reset time | Task 3's Code Writing: `waiting: usage-limit, until 15:00` |
| The reset time passes | `step.resumed`, and a prompt to continue | At 15:00, the Implementer is prompted to go on |
| Herdr: a pane idle, with no `finish` | A health flag, **silent**. Never a state | The Run still shows the Step as running |

### What it is not

***HQ prompts an agent that exists; it decides nothing.*** The prompt only says "what you waited for has happened". The agent decides what to do next.

An idle pane is **not a failure**: the Run never changes a state because a screen looks quiet.

> [!TIP]
> **Why translate at all?** DDD calls this an **anticorruption layer**: a translator at the border that keeps one area's model out of another's.
>
> The Run never learns what a Herdr screen looks like. If Herdr changes, only the translator changes.

> [!NOTE]
> **Not decided yet (G13):** how a pane is bound to a role and a Step instance. HQ "accepts a finish only for the Step instance it assigned to that pane", but agents start their own Steps. When that assignment is made is open, for slice 2.

> [!EXAMPLE]
> M2's Team lead runs `hq wait --for step.ready` and ends its turn.
>
> Refereeing Round 1 on Task 3 ends `red-tester`. HQ records that the next Step, Refereeing Fixes for the Tester, is ready, and types a prompt into the Team lead's pane.
>
> The Team lead wakes, and starts the Tester on the fix.
