# Skills

The planning skills this repository uses, pinned copies in `.claude/skills/`.

| Skill | What it does | Source path |
|---|---|---|
| wayfinder | Plans an effort too big for one session as a map of decision tickets on GitHub Issues | `skills/engineering/wayfinder` |
| grilling | Asks the owner questions, one at a time, until a decision is clear (the default kind of Wayfinder ticket) | `skills/productivity/grilling` |
| grill-me | The same as a quick one-off interview | `skills/productivity/grill-me` |
| domain-modeling | Keeps `GLOSSARY.md` and the decision records (`docs/adr/`) as decisions land | `skills/engineering/domain-modeling` |
| research | Answers a factual question from outside the repository, as a subagent | `skills/engineering/research` |
| prototype | Builds a quick throwaway to settle "how should it look or behave" | `skills/engineering/prototype` |
| to-spec | Turns a cleared map into one spec | `skills/engineering/to-spec` |
| to-tickets | Slices a spec into implementation tickets | `skills/engineering/to-tickets` |
| handoff | Moves work into or out of a map when a session grows too big | `skills/productivity/handoff` |
| setup-matt-pocock-skills | Writes the tracker and domain-docs setup under `docs/agents/` (already done) | `skills/engineering/setup-matt-pocock-skills` |

- **Source:** [mattpocock/skills](https://github.com/mattpocock/skills), MIT, at commit `7dd7987c1ed67ba8703b93955830fc755546ec21` (13 December 2026).
- **`docs/agents/issue-tracker.md` and `docs/agents/domain.md`** are that collection's setup templates, taken unchanged at the same commit.

**Updating a skill** is a pull request of its own: copy the new version from the source at an exact commit, and update the commit above.
