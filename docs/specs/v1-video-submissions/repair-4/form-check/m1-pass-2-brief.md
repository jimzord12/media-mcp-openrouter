# Form Check of Repair Milestone 1, pass 2: the brief, word for word

Local paths replaced by placeholders. Profile `agent-docs-reviewer`. Reviewed commit a964429.

> Form Check, pass 2 of at most 5, of Repair Milestone 1 (TASK-84) of the Repair of Pit Stop 4 of the JZ Software Factory in this repository. You are a fresh Reviewer; your role file is `jz-software-factory/roles/reviewer.md`, and the Form Check is in `jz-software-factory/phases/delivery.md` ("Form Check"). Use the skill in `.agents/skills/agent-docs-review/SKILL.md`.
>
> - Project root: `<session checkout>`, branch `task-84-cloud-session-network-refusals`, reviewed commit a964429.
> - The change: the diff in `<diff file>`. Touched path: `docs/project/claude-code.md` ("In a cloud session", the paragraph on the Docker daemon; "What auto mode refuses"; "The cloud environment", the two paragraphs on the network). The change is one part.
> - The intent: the change carries out these Machinery Improvement Orders. Each order asks for its Friction Report's "What would have prevented it", read in the report itself in `docs/machinery-friction-inbox/`: TASK-68 `2026-12-11-cloud-session-cannot-pull-postgres-18-from-docker-hub.md`; TASK-73 `2026-12-07-cloud-session-network-blocks-northflank-docs.md` (its part "Seen again on 11 December 2026").
> - Round 2. Lead lenses: The cold walk; Routing and discoverability. Pass 1's findings and what was done with each are in `docs/specs/v1-video-submissions/repair-4/form-check/m1-pass-1-report.md`; check that each one taken is resolved and that its fix opened nothing new.
> - Link check, run before this pass: `node scripts/check-links.mjs` printed "check-links: 741 files, 1742 links, all resolve".
> - Decisions already settled (by the Manager): for TASK-73, the order is the `web-fetch` agent first, then the web-scraping connector (Supadata), then the Manager; the connector read is allowed to the Manager and a Team lead only, when their session lists it, and is not a call that the profiles' line on paid or external services bars; it is one page per fact needed, with no crawl or map; every other agent asks the role that started it; the URL and the quote are recorded; the profiles and the environment's allowed hosts are not changed.
>
> Report in your profile's format, with an APPROVED/FINDINGS verdict and each finding's severity and file:line anchor.
