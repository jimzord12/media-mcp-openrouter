# Form Check of Repair Milestone 1, pass 1: the brief, word for word

Local paths replaced by placeholders. Profile `agent-docs-reviewer`. Reviewed commit 7f4326a.

> Form Check, pass 1 of at most 5, of Repair Milestone 1 (TASK-84) of the Repair of Pit Stop 4 of the JZ Software Factory in this repository. You are a fresh Reviewer; your role file is `jz-software-factory/roles/reviewer.md`, and the Form Check is in `jz-software-factory/phases/delivery.md` ("Form Check"). Use the skill in `.agents/skills/agent-docs-review/SKILL.md`.
>
> - Project root: `<session checkout>`, branch `task-84-cloud-session-network-refusals`, reviewed commit 7f4326a.
> - The change: the diff in `<diff file>`. Touched path: `docs/project/claude-code.md` ("In a cloud session", the paragraph on the Docker daemon; "What auto mode refuses"; "The cloud environment", the paragraphs on the network). The change is one part.
> - The intent: the change carries out these Machinery Improvement Orders. Each order asks for its Friction Report's "What would have prevented it", read in the report itself in `docs/machinery-friction-inbox/`: TASK-68 `2026-12-11-cloud-session-cannot-pull-postgres-18-from-docker-hub.md`; TASK-73 `2026-12-07-cloud-session-network-blocks-northflank-docs.md` (its part "Seen again on 11 December 2026").
> - Round 1. Lead lenses: Principle, not incident; Ownership and single source. No earlier rounds.
> - Link check, run before this pass: `node scripts/check-links.mjs` printed "check-links: 739 files, 1742 links, all resolve".
> - Decisions already settled (by the Manager, in Task Examination): for TASK-73, an agent whose session lists the web-scraping connector (Supadata) reads the blocked page through it and records the URL and the quote; an agent whose session lacks it asks the Manager, one level at a time; the order is the `web-fetch` agent first, then the connector, then the Manager; the environment's allowed hosts are not changed.
>
> Report in your profile's format, with an APPROVED/FINDINGS verdict and each finding's severity and file:line anchor.
