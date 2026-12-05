# Taking a round's optional findings after it approved costs a whole new review round each time

- **Status:** done
- **Raised by:** team lead, TASK-20, 2026-12-05
- **Decided by:** owner, 2026-12-05, accepted. Carried out in the agent docs review skill's loop, "When to stop", on branch `docs/review-diff-and-artefact-map`
- **Seen again:** 2026-12-05, team lead, TASK-21. The manager's brief asked for what this file proposes: after an approving round, the next round got only the diff of the optional fixes, as a file. Round 3 approved the whole change; rounds 4, 5 and 6 read only the diff of the fixes (77 lines in round 4, fewer after) and took about 90, 65 and 30 seconds, against about 270 seconds for a full round. Round 5 still found one Material finding, which a fix of round 4's optional findings had caused, so the short round is worth keeping. Minor findings were not limited, and each short round raised new ones on its own diff only.

## Problem

The agent docs review ends when a round approves. A round that approves still lists Minor findings, and the rule for TASK-20 was to take them before deciding on another round, never after the last verdict, so that the branch holds no text no reviewer read. Each such edit then needs a full fresh round, with a reviewer that reads every file again and finds new Minor things.

In TASK-20 rounds 4, 7, 8, 9 and 10 approved. Rounds 4, 7, 8 and 9 each carried three to eight Minor findings, all taken, and each time a full round followed. One of them paid for itself: a Minor fix after round 4 caused two Material findings in round 5. The others found only more Minor findings. The review used all ten rounds, and the last round's three Minor findings stay open because nothing may follow the last verdict.

## Proposal

After an approval, the round that checks the optional fixes is a short one: the reviewer is given the diff of those fixes and reads only them and what they touch, by the lenses of the cold walk and of ownership. It may raise Material findings only. Minor findings on text an earlier round already approved are listed for the next reviewed change to those files and do not reopen the loop. Say so in the review skill's loop, under "When to stop".

Alternative considered: never take optional findings after an approval. Round 5 shows the cost: real improvements would wait for a later task, and a later task reads them without this one's context.
