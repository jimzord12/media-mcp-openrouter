# The Behaviour Check's Done-when names only the Attempt Limit for an order not done

- **State:** Declined (Pit Stop after Milestone 3, 2026-12-11): decision 74's reading holds ("as at" borrows the choices, not the moment), no order has gone to the Manager before its runs, and changing the Factory Core's words would cost a full Repair order
- **Written by:** Team lead, Repair Milestone 4 of the second Pit Stop of batch v1-shared-service (TASK-53), 2026-12-10, from the Implementer's cross-file check after Form Check pass 5 (Manager decision 74)

## What happened

The Behaviour Check's table, in `jz-software-factory/phases/delivery.md`, says an order may end the Step "not done in this Pit Stop" only when "the Manager has decided, at the Behaviour Check Attempt Limit, that it is not done". Repair Milestone 4 added, in `docs/project/claude-code.md` ("Run a side of a Behaviour Check"), two cases in which an order goes to the Manager before any run: its old-side runs cannot go before the change is committed, or the Team lead is itself an Agent-tool sub-agent in a worktree. In either case the Manager decides how it goes on "as at the Behaviour Check Attempt Limit". So the Manager may now decide "not done" before the limit, which the Done-when's wording does not name.

The Form Check had no pass left, so the Manager chose to leave the factory's text as it is (decision 74): "as at" reads as borrowing the choices, not the moment.

## What it cost

Nothing yet: no order has gone to the Manager before its runs.

## What would have prevented it

The Done-when naming both moments, for example "at the Behaviour Check Attempt Limit, or for an order sent to it before its runs".
