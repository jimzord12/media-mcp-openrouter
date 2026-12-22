# Auto mode refuses the `psql` list of test databases that briefs ask agents to clean up with

- **State:** Open
- **Written by:** Team lead, Milestone 3 of v1-video-submissions (TASK-67), 22 December 2026, from the Implementer's report of TASK-67.3's Task Contract
- **Ratings (Pit Stop after Milestone 3 of v1-video-submissions):** Impact Minor, Complexity Small, Risk Low. Skips: 1
- **Triage Card (Pit Stop after Milestone 3 of v1-video-submissions):** card 4 of 5; Skip, decided by the Manager on the owner's behalf (decision 38)
- **Related:** `2026-12-07-auto-mode-refuses-ordinary-commands.md` (Closed, fixed). That report was about a `curl`, a force push and a branch delete; this is another command of the same kind.

- **Seen again:** 2026-12-22, Team lead, Task Contract Examination of TASK-67.5. A contract stated a fact about Node 20, which the release runner uses and this session does not have. The Team lead tried to run the fact on a Node 20 fetched from the package registry (`npx --yes node@20.19.0 -e ...`, the pinned form the conventions give for a tool the project does not install). The safety check denied it. The fact was checked against Node's documentation instead, through the web-scraping connector, and the clause was corrected to avoid the one API the page does not name. A fact about another Node version therefore cannot be run in a cloud session.

## What happened

A brief for an agent that runs the integration tests gives the `TEST_DATABASE_URL` of the disposable PostgreSQL 18 and says "drop any database a run of yours leaves behind", as the Team lead's briefs of Milestone 2 and of this Milestone did. In a Claude Code cloud session, the Implementer of TASK-67.3's contract ran one command that listed the databases with `psql` and then ran the integration suite on its stand-in. The session's auto mode safety check denied the command. The agent did not retry it another way, so the integration suite never ran on its stand-in, and the rows of its contract that say what each existing integration test becomes came from reading the tests, not from a run.

The agents of TASK-67.1 and TASK-67.2 listed databases the same way and were not refused, so the refusal is not predictable.

## What it cost

One check of a contract's claims was not run before the contract was examined. The Team lead approved those rows on the reading and left the proof to the Referee Round.

## What would have prevented it

The brief not asking for it. The integration suites drop the databases they make (`createTestDatabase` and its `drop`), so "drop any database a run of yours leaves behind" asks an agent to check something the suite already does, with a command the safety check may refuse. From TASK-67.3's Tester and Implementer on, this Milestone's briefs say: do not list or drop databases with `psql`; the suites drop their own. The Team lead checks for leftovers itself in Cleanup.

A second, smaller friction from the same report: an agent that needs an earlier Task's contract reads it by printing the whole backlog entry (`backlog task view <id> --plain`), and two entries overflowed the tool's output. The Team lead hands the cited clauses over in a file, as Build asks, so only a contract writer meets this.
