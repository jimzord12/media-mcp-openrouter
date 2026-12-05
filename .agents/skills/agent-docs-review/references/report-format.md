# Report format - what the reviewer returns

The reviewer profile (`.claude/agents/agent-docs-reviewer.md` in this repository) condenses this
file and `lenses.md`; change it with them.

One report per round, in this order, under about 600 words, without restating the change. In a
short round (`loop.md`, "When to stop"), read the fixes' diff and what it touches, and report
Blocking and Material findings only.

1. **Lead lenses** - the round's two lead lenses; in round 5 or 10, the reviewer's own choice
   and why.
2. **Not checked** - what could not be verified and why, or "nothing".
3. **Project rules found** - one line each; "none found" where absent.
4. **Findings**, grouped Blocking, Material, Minor, Note, numbered for citation as
   `R<round>-<n>`. Each: `file:line`, what is wrong, why it matters to the next reader, the
   smallest fix. A duplication or contradiction gives both anchors. A finding without an anchor
   is a Note.
5. **Earlier findings** - each one fixed, still open, or re-raised with the reason the reviewer
   disagrees with its disposition.
6. **Works well** - one line the author should keep.
7. `Verdict: APPROVED` or `Verdict: FINDINGS`.

## Severity

- **Blocking** - would drive an agent to the wrong behaviour: contradicts a standing rule,
  misstates a term, path or identifier, or sits where the layout rules forbid it.
- **Material** - does not fit the system: wrong file or section, duplicated or overfitted,
  appended beside an owner, broken or missing pointer, undiscoverable, timelessness break,
  closed set without a legend, unrelated edit, changed line endings.
- **Minor** - drift a reader would notice but not misread.
- **Note** - an observation, an alternative, or anything without an anchor.

## Verdict

- **APPROVED** - no Blocking or Material finding remains.
- **FINDINGS** - at least one Blocking or Material finding.

The requested sentence in the wrong file, or beside a rule it now half-duplicates, is FINDINGS:
approval means the change fits the system, not that the words are right.

## Disposition

The author answers every finding with one of these, written beside the finding's id and handed
to the next round:

- **fixed** - changed; the next reviewer confirms it.
- **declined** - not changed, with the reason. A later reviewer re-raises it only with the reason
  it disagrees.
- **deferred** - not changed in this change, with the named place it is tracked.
