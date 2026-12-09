# Factory design session: Docker-first merge (9 December 2026)

A design session that merges the owner's Docker-first research (running the factory on a Raspberry Pi) into [the JZ Factory book](jz-factory-book/README.md), and reviews the book with fresh eyes.
Started by the Manager of Release Batch `v1-shared-service` at the owner's request.
Design only: nothing here is in force until written into the factory itself.

Branch: `drafts/jz-factory-book-docker-first`.

## Starting point

- The book already names a Raspberry Pi 5 as the reference machine (chapter 2) and leaves Docker as an open question "before slice 3" (chapter 7).
- So the Docker-first research mostly answers chapter 7's Docker row, and may reshape chapters 3, 4, 5, 17 and 18.

## The source

The owner's Docker-first research: "Software Factory: Raspberry Pi 5 infrastructure blueprint", version 1.0, 9 December 2026 (837 lines; 20 interview answers Q01 to Q20 marked LOCKED, plus assistant-proposed defaults, gates G0 to G11, a runbook and an operations handbook).
Called "the blueprint" below. Not in the repository yet: committing it needs the owner's OK.

## Map: the blueprint against the book

Legend: ✅ agrees, ➕ extends the book, ⚔️ conflicts (needs an owner decision).

| # | Topic | Book | Blueprint | Kind | Chapters |
|---|---|---|---|---|---|
| M1 | The machine | Pi 5 as reference machine, always on (ch. 2) | Pi 5 8 GB, Pi OS Lite 64-bit, Ethernet, microSD, Docker Engine; no IaC, manual runbook | ✅➕ | 2 |
| M2 | Where agents run | One Herdr server; Workspace per Release Batch, Tab per Milestone, Pane per agent (D4) | Q12 LOCKED: a container per Release (Manager) and per Milestone (Team lead + Engineers), each with its own Herdr server; independent clones | ⚔️ | 3, 4 |
| M3 | Who starts agents | The Manager and Team leads start agents through Herdr themselves (D2) | "Agents decide, dispatcher executes": a trusted host dispatcher validates and performs every Docker/Herdr operation | ⚔️ | 3, 4, 12 |
| M4 | Factory HQ vs dispatcher | HQ: state, transitions, guards, API, serves the Web App | Dispatcher + Hono API on the host, systemd, loopback only | ✅ same thing, renamed; HQ gains Docker control | 3 |
| M5 | Source of truth | Git event log is the truth, written in each Step's commit; libSQL is a cache rebuilt from Git (D3) | Local SQLite is authoritative; sanitized JSONL exported to GitHub in batches through an outbox; Git is not a transactional store | ⚔️ | 5, 6, 12 |
| M6 | Web App hosting | Served by HQ on the Pi, reached over Tailscale (D24) | Q05 LOCKED: Next.js portal on Vercel; the browser calls the Pi over Tailscale Serve (CORS, exact Origin, Tailscale identity headers); Pi-hosted same-origin as fallback | ⚔️ | 17 |
| M7 | Engines | Claude Code only in version 1 | Claude Code and Codex both REQUIRED in the worker image; subscriptions only, no API keys (Q06) | ⚔️ small | 4, 9 |
| M8 | Subscription auth | Not covered | Go/no-go gate G4: native login per container slot, no shared writable `~/.claude` across containers, refresh races | ➕ big risk | 4, 18 |
| M9 | Secrets | `jzf secret set`, Owner Setup List (slice 6) | Doppler Cloud (Q13) for the factory's own secrets; scoped per trust domain; deploy secrets never in engineer containers | ➕ | 8, 16 |
| M10 | Notifications | Pushover per Blocker Decision | Pushover (Q14), levels info/warning/critical, dedupe | ✅➕ | 17 |
| M11 | CI and heavy work | GitHub CI | Heavy builds, Playwright/E2E, production builds on GitHub Actions; Pi does lint, typecheck, small tests (Q10) | ➕ | 15 |
| M12 | Resources | No limits | Static caps + admission checks (Q16): start with 1 release + 1 milestone + 1–2 engineers, ~4–5 agents total | ➕ | 4, 12 |
| M13 | Security | Not covered | Nine-control baseline: worker network isolation, non-root, no Docker socket, SSH keys only, tailnet grants | ➕ | new |
| M14 | Turso | Optional sync | Optional, only after semantics validation; replication is not backup | ✅ | 5 |
| M15 | Roadmap | Slice 1 = template + `jzf init` (risk first, D25) | Stages 0–7, infrastructure first, gates G3/G4/G5 go/no-go before unattended agents | ⚔️ order | 18 |
| M16 | Phone sitting | Discovery in a Claude Code cloud session (D23) | Claude/Codex app on the phone conducts the sitting and prepares the repository | ✅ | 8 |
| M17 | Enforcement | `jzf step finish` the only commit path (D5) | Push credentials dispatcher-managed or scoped helper; same-container roles share credentials | ➕ | 6 |

## Decisions

One section per decision, in the order taken. A later section wins over an earlier one it contradicts.

### S1. Revise the book in place

- **Question:** revise the book in place, or write a new edition beside it?
- **Chosen:** in place, on branch `drafts/jz-factory-book-docker-first`. Each changed chapter keeps the old choice under "Why this and not something else" with its date.
- **Why:** the blueprint changes about 8 of 18 chapters (2, 3, 4, 5, 12, 17, 18, plus decisions and glossary) and adds one (security and infrastructure). That is under half. The book's own rule says it holds what is true now; Git keeps the old text.
- **Who:** the design session, after the owner sent the blueprint without objecting; reversible.
