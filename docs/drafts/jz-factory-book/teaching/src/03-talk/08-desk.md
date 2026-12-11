# 3.8 The Owner's desk

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

### The problem

The owner should see, in seconds, whether they are needed, and answer in a tap. But the owner's words must never become an agent's instructions by accident.

### Desk ← Run: what the owner sees

HQ's API and a live WebSocket (a connection that stays open, so the page updates by itself) feed the Web App:

- **Pulse:** the roll-up state, the cost of the day, any wait.
- **Needs you:** Blockers, Product Question defaults, setup items, the **Review stack**'s cards (swipe cards for what the owner should see but need not answer now: friction recommendations, hard-to-undo decisions).
- **Run map:** the Step instances with their state, time, tokens, commit and findings.

### Desk → Run: what the owner sends

| The owner | Through | Becomes | Example |
|---|---|---|---|
| Answers a Blocker | Needs you | Owner input in HQ's database; the Manager commits it as a decision on its next Step | The owner answers the callback-address Blocker |
| Taps **Done, verify** (or `jzf setup verify`) | Needs you, or the host socket | HQ's Setup Verify; a pass records `setup.verified` | The owner finishes a setup item on GitHub, then taps Done, verify |
| Taps **Something's wrong**, with a text | Needs you, or the "it's live" Pushover | An `owner-request` event that the Manager waits for | "Sign-in loops back to the home page on my phone." |
| Pauses or resumes | Pulse, or `jzf pause` / `jzf resume` | Refused starts, `waiting: owner (paused)`, then a wake | The owner pauses on Wednesday evening and resumes on Saturday |
| Swipes a card | The Review stack | Right accepts, left rejects; HQ acts on it | Right on a friction recommendation files it as a factory issue ([3.9.2](09-outside.md)) |

### What it is not

**Not a chat with the agents.** What the owner sends from the desk does not go straight into an agent's prompt. An answer becomes owner input, and the Manager turns it into a decision.

### Good to know

**Pushover**, the notice on the owner's phone, carries two kinds of message: "needs you" and "it's live". When HQ can name the fix itself (a login expired), the notice holds the exact command.

> [!WARNING]
> **Watch out: other web pages cannot act as the owner.** Tailscale adds the owner's identity to every request from their device, *whichever page made it*.
>
> So HQ also requires the `Origin` header to equal the Web App's own address on every change and every WebSocket. Spike S5 tries a cross-site write.

> [!TIP]
> **Why does a Blocker answer go through the Manager, not straight into Git?** The Desk's model holds the owner's words; the Run's model holds decisions.
>
> The Manager turns one into the other, with a reason, as a decision record.

> [!EXAMPLE]
> The owner's phone shows "Finish Line needs you: 1 decision". In Needs you, the callback-address Blocker waits.
>
> The owner answers it; the answer waits in HQ's database as owner input, until the Manager commits it as a decision on its next Step.
