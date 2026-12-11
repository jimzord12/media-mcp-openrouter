# 3.11 Summary: the page to reread in month four

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

### Three doors into HQ, one per caller

- Agents: the **mailbox** (`hq`; known by folder).
- The owner on the Pi: the **host socket** (`jzf`; known by Linux user).
- The owner in a browser: the **Web App's API** (known by Tailscale's identity header and an `Origin` check).

HQ's own roads out: Herdr (`docker exec`), Docker, the Git keeper's drop folder, outside services.

### A request

It is written atomically into `out/`, found by HQ's one-second poll, checked as hostile input, answered in the read-only `in/`. Its ID makes a retry harmless (idempotency).

### Bounded contexts

Areas where each word has one meaning: the Run, Product definition, the Runtime, Code custody, the Owner's desk, Know-how, the Shipyard, and outside services.

***A context is not a component:*** HQ holds four.

### What crosses each border

- **Run ↔ Runtime:** `hq start …`, `hq stop`, `hq wait --for`; back come crashes, limits and idleness, translated into the Run's words.
- **Run ↔ Code custody:** `hq step finish` sends a bundle; the keeper pushes the exact commit, fast-forward only; `hq sync` fetches into the read-only mirror; only HQ merges, and it guards `main`.
- **Know-how → Run:** the Playbook's graph, the context pack, the pins.
- **Product definition → Run:** Brief Approval, the spec and map at Plan Merge, the Tasks; a spec change goes back through the Architect. HQ never reads their meaning.
- **Run ↔ Desk:** Pulse, Needs you and the Run map out; Blocker answers, `setup.verified`, owner fix requests, pause and resume in.
- **Outside services:** only through HQ, by scoped tokens; issue search returns numbers only.
- **Shipyard:** only friction issues out, and package versions in.

### Watch the words

These change meaning at a border: start, brief, step, Round, records, Milestone, agent.

> [!EXAMPLE]
> The whole chapter in one moment: the Referee finishes Task 3's Refereeing through the mailbox; HQ checks the request, the Git keeper pushes the exact commit, and the Run readies the next Step.
