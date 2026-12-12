# Round 2 review, by the consolidation session (11 December 2026)

The consolidation session's review of [02-contexts.md](02-contexts.md).

## Verdict

- The eight contexts hold, and "a context is not a component" is the most useful line for the book: Factory HQ hosts four contexts.
- §4 (what crosses each border) becomes the spine of the book's chapter 3, "How the components talk", and of the interface catalogue.
- Product definition (K2) is named in the book: it explains why HQ moves the spec and the map but never reads their meaning.

## How each finding is settled

| Finding | Settled as | Where it goes |
|---|---|---|
| A1 to A4 ("step", "start", "brief", "records") | Wording | Chapter 3 and the glossary: one line per meaning; "Step instructions" for a Step's brief |
| A5 (four layers, five in the table) | Wording | Chapter 14's rewrite says five; the pilot's 2.8 gets its missing Skills row (done) |
| A6 (`--outcome done`) | Wording, fixed | Teaching 2.5.6 now uses the Referee's `--outcome green` (done) |
| B1 (what HQ learns at finish cannot be in the commit) | Gap | G10, slice 2 (event format), next to G2 |
| B2 (who writes work records) | Same as G2 | G2 widened |
| C1 (how HQ learns the work tree) | Gap | G11, slice 2; the interface catalogue marks it open |
| C2 (where the friction inbox lives) | Gap | G12, slice 2 |
| C3 (how a pane is bound to a role and a Step instance) | Gap | G13, slice 2 (it shapes `hq start` and `hq step start`) |
| C4 (where the Context bank lives) | Gap | G14, slice 3 |

## The open questions (§8)

1. **Name Product definition?** Yes, in chapter 3.
2. **Operations commands** (`upgrade`, `adopt`, `doctor`, `away`, token warnings, the dead-man check): kept on the Owner's desk for now; no new context is named until a slice needs one.
3. **`hq wait --for` event names:** the interface catalogue lists them, marked "names final in slice 2".
4. **The Run's aggregate root:** left to slice 3. No Round 3 is needed for the book now.

## What the child does next

Nothing until asked. A Round 3 is started only if chapter 3 or the flows meet a modelling question.
