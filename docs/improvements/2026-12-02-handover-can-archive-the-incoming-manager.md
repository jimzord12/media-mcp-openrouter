# The handover can archive the incoming manager, and its reports are too long

- **Status:** done
- **Raised by:** outgoing and incoming manager, first manager handover, 2026-12-02
- **Decided by:** owner, 2026-12-05, replaced by a simpler succession rule: a fresh session of the same role continues from the files the factory keeps and a short Handoff Note, approved one level up. Carried out in the factory's Manager and Team lead role files ([the Manager's succession](../../jz-software-factory/roles/manager.md#when-its-context-runs-low))

## Problem

Three things in "Changing the manager" in the Company protocol did not fit the first handover.

1. Step 3 says the outgoing manager starts "a new main session". In the desktop app it starts a side session, nested under itself. Step 6 then has the incoming manager close the outgoing session, and archiving a session can also archive the side sessions it started. Followed as written, the handover could archive the new manager.
2. The app only archives a session the owner has agreed to archive. Step 6 reads as if the incoming manager closes the outgoing session on its own.
3. The understanding check produced a report of about 1,500 words, which the owner said was far too long to read. The check is between the two managers, and the owner needs only the verdict.

Also stale: the "Checks" bullet under "Pull requests" still says a pull request shows no automated checks. `.github/workflows/ci.yml` now runs on every pull request. It does not run the Compose smoke test.

4. A request the owner had made to the outgoing manager, renaming the tech lead to "team lead", was not in the handover note. The owner had to repeat it. Accepted by the owner on 2 December 2026: step 2 of the handover now lists "requests the owner has made that are not yet done".

## Proposal

Change the protocol, which is the owner's decision:

- Step 6: after the owner approves, the incoming manager first detaches itself to top level, confirms it, and only then asks the owner to agree to archiving the outgoing session.
- Step 4: the questions and answers go into a file the two managers share. The owner gets the green light in a few lines, as [the owner preferences](../OWNER-PREFERENCES.md) describe.
- "Checks" bullet: say that the pull-request checks run on every pull request, that the evidence and the manager's spot checks are still the gate, and that `pnpm run smoke:compose` is run locally before merging a change to the Dockerfile, Compose, migrations or startup.
