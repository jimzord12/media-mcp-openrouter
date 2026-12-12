# 4.8 A usage limit; then pause and resume

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

### The problem

All agents usually share one subscription, so they hit its usage limit together, the Manager included. No agent can wake the others.

**Who can:** HQ, which uses no model.

### The setting

13:10. M2's Implementer is in Code Writing for Task 3 when the account hits its limit. It resets at 15:00.

![A usage limit and the wake](../diagrams/f4-limit.d2)

### Step by step

1. **The agent's pane shows the limit screen,** with the reset time.
2. **HQ reads the pane** through Herdr.
3. **HQ marks the Steps** `waiting: usage-limit, until 15:00`. The Web App shows a clock on them.
4. **Events still come due.** An event the Manager waits for (`hq wait --for`) is **queued** for its pane, not sent: it would land on a limit screen.
5. **At 15:00 HQ checks the pane:** is the input box empty and the agent idle? Only then does it prompt, so a prompt never picks a menu option on the limit screen.
6. **HQ prompts the agent:** continue.
7. **HQ delivers the queued event** to the Manager.
8. **The Step is running again.** Nobody was asked.

### What it is not

***A usage limit is not a failure.*** The Step is `waiting`, with a reason and a time. At the reset, the same agent continues in the same pane.

> [!WARNING]
> **Weekly limits mean waits of days.** Pulse shows the reset day and time, and a wait over 24 hours sends a Pushover. The plan's "extra usage" stays off, so a limit stops the agents instead of billing the owner.

### Good to know

> [!NOTE]
> **Still to prove.** Spike S16 meets a real limit before slice 3 builds this.

> [!EXAMPLE]
> From 13:10 to 15:00, Pulse shows a clock on Task 3's Code Writing: `waiting: usage-limit, until 15:00`.
>
> At 15:00 the Implementer is prompted to continue, and goes on where it stopped. The owner did nothing.

## 4.8.1 The owner's pause and resume

### The problem

The owner wants the rest of the week's allowance for their own work.

### The setting

Wednesday evening: the owner runs `jzf pause finish-line` (or taps pause in Pulse).

![Pause and resume](../diagrams/f4-pause.d2)

### Step by step

1. **The owner pauses** the project.
2. **Running Steps finish their turn.** (`jzf pause --now` stops them too: every Step is safe to run again.)
3. **The Team lead asks to start the next Step…**
4. **…and HQ refuses:** the Step waits as `waiting: owner (paused)`.
5. **HQ remembers the pane that asked.**
6. **Saturday: the owner resumes** (`jzf resume`).
7. **HQ prompts that pane:** ask again.
8. **The Team lead asks again,** and the Step starts.

If `--now` stopped the standing roles too, resume first restores them (`hq status --mine`, as after a reboot).

### What it is not

***A pause is not an abandon.*** Nothing is lost or closed; the project waits.

> [!TIP]
> **Resume is the same wake as after a usage limit.** HQ keeps time and prompts; it decides nothing.

### Good to know

> [!NOTE]
> **Related controls.** A quiet schedule ("paused Saturday and Sunday") applies a pause and a resume at set times. `jzf abandon` stops a batch or project for good, keeping every branch and record on GitHub.

> [!EXAMPLE]
> Wednesday evening, M2's Team lead asks to start the next Step, and HQ refuses: `waiting: owner (paused)`.
>
> Saturday, the owner runs `jzf resume`. HQ prompts the Team lead's pane; it asks again, and M2 goes on.
