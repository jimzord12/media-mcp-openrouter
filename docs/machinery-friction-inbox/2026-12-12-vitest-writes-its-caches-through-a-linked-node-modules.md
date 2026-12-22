# A Vitest run in a stand-in copy writes its caches through the linked node_modules into the worktree

- **State:** Open
- **Written by:** Team lead, Repair of Pit Stop 5 of batch v1-video-submissions (Repair Milestone 2, TASK-93, recorded in Repair Milestone 3's Result Recording, TASK-94), 2026-12-12
- **Ratings (Pit Stop after Milestone 3 of v1-video-submissions):** Impact Minor, Complexity Small, Risk Low. Skips: 1
- **Triage Card (Pit Stop after Milestone 3 of v1-video-submissions):** card 5 of 5; Skip, decided by the Manager on the owner's behalf (decision 38)

## What happened

"Tests against a stand-in" in `docs/CONVENTIONS.md` has an agent copy the repository into its folder for throwaway files, link each part's `node_modules` to the worktree's, and run `./node_modules/.bin/vitest run --project unit <path>` from `<copy>/shared`. It ends "Nothing is written into the worktree." A plain Vitest run in such a copy writes its caches (`.vitest-cache`, `.vite`) under `node_modules`, so through the link into the worktree's real `node_modules`. In Repair Milestone 2 it was met three times: by two contract writers in their probes, and by a Tester.

## What it cost

Each agent that noticed spent a few steps finding where the files came from. `node_modules` is ignored by Git, so nothing reached a commit, and no run failed. Two agents running in copies linked to one worktree share those caches, which the rule's last sentence is there to prevent.

## What would have prevented it

The command in "Tests against a stand-in" carrying the flags that keep the caches out of the link, as the mutation runner's own runs do: `--no-cache --no-fsModuleCache --fsModuleCachePath=<a folder in the copy> --configLoader=native`. The form with its flags needs one run in a stand-in copy to prove that nothing new appears under the worktree's `node_modules`.
