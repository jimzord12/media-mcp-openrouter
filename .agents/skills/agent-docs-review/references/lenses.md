# Lenses - what the reviewer checks

The reviewer profile (`.claude/agents/agent-docs-reviewer.md` in this repository) condenses this
file and `report-format.md`; change it with them.

Every round covers all eight lenses. A round *leads* with two of them (`loop.md`): it spends its
depth there first and says so in the report. A Blocking finding is reported from any lens in any
round.

## Discovery - before any lens

Review against the project's own rules. Find them first, and note in the report what you found
and what you could not:

1. **Root instructions.** `AGENTS.md`, `CLAUDE.md` and their nested copies; any file they import
   or name as mandatory.
2. **Layout rules.** Where each kind of agent document is meant to live, which folder is the
   canonical copy and which only holds tool-specific bridges or settings.
3. **Routers.** Tables or lists of the form "before you do X, read Y", skill listings, sub-agent
   listings. These decide whether a file is ever loaded.
4. **Vocabulary.** A glossary, a terms file, or the names the code uses for its entities.
5. **Dated versus standing.** Which files are records (decision logs, changelogs, progress notes,
   memory) and which state standing rules.
6. **Text conventions.** Line endings and formatting (`.gitattributes`, `.editorconfig`, a
   formatter config), heading and list style of the neighbouring files.

Where the project says nothing, apply the defaults written under each lens below.

Then, before opening the diff, write down for yourself the principle the intent implies, the
cases it should cover and the cases it should not. The diff must not be what tells you what the
feedback meant.

## 1. Principle, not incident

- Is the principle captured, or only the triggering example? Would the text fire on the
  triggering case, and on two or three other cases of the same kind?
- Would it fire where it should not? Guidance that would apply to every sentence is
  over-general; guidance that fits only the example is overfitted.
- Does each instruction state its reason? An agent that knows why can handle the case the rule
  did not foresee; one that only knows the rule applies it mechanically.
- Examples illustrate without over-anchoring: an agent copies the shape of the one example it
  sees. Prefer two contrasting examples, or say what part of the example is incidental.
- Can a reader tell a hard rule (never broken, whatever a brief says) from a default or a
  procedure?

**Prove it** by naming a concrete case the text gets wrong: one it misses, or one it wrongly
catches.

## 2. Ownership and single source

- Did the change land in the file that owns the behaviour? Search the project for the concept
  and decide whether a better owner exists.
- Separate the file that *states* the rule from those that repeat it, point at it, or apply it
  (a report template, a checklist). The rule belongs in the first; the others change only if
  they would now contradict it.
- Does the same rule now live in two places? Does it contradict, or half-repeat, guidance in the
  same file or a neighbour?
- Does it restate a number, limit or closed set another file owns? Those are pointed at, never
  copied, because the copy goes stale silently.
- Did a pointer that should have changed (a router row, a link, a sub-agent's brief) stay as it
  was?

**Prove it** with both anchors: the new text and the existing text it duplicates or contradicts.

## 3. Consolidation and fit

- Where existing guidance already covered part of it, was that guidance amended, generalised or
  merged, or was a paragraph appended beside it? Appending next to an owner is a finding even
  when the words are right.
- Structure, hierarchy, list and table shapes, sentence length and tone match the surrounding
  document. A reader who learned the file's shape should not have to re-orient.
- Terms as the project's vocabulary spells them; code identifiers, paths and commands exactly as
  the code spells them. Check the source, not memory.
- Default where the project has no vocabulary file: one name per concept throughout, the name
  the code uses.

**Prove it** by quoting the neighbouring text whose shape or term the change breaks.

## 4. The cold walk - can the next reader act?

Read the changed text as an agent that never saw the conversation, holding only what the project
loads for it. Try to act on each instruction.

- Is every term defined or linked? Every path real? Every "see above" findable?
- For a document that defines states or steps (a protocol, a brief, a checklist): trace each
  state from the rule that writes it to every rule that reads it. A state nothing writes, or one
  nothing reads, is a gap; a step with no way out (stopped work with no resume path) is a gap.
- Walk it once per consumer role: the agent that decides, the one that does the work, the one
  that resumes after an interruption, the one that reviews.
- Does the text depend on the conversation that produced it ("as discussed", "the new rule")?

**Prove it** by naming the step where the cold reader stalls or acts wrongly, and why.

## 5. Routing and discoverability

- Will the agent that needs this text load it, at the moment it needs it? A file no router,
  listing or link names is as absent as one never written.
- A skill's `description` says when to use it, in the third person, specifically enough to
  trigger on the real requests and not on unrelated ones. A sub-agent's description says what
  it does and what it never does.
- On-demand material is linked, not imported into a file that loads every session; standing
  rules every agent needs are not buried in a file loaded only for one task.
- A router skill's `SKILL.md` stays short and points to the one reference that matches the
  task; each reference stands on its own for its domain.
- Canonical content lives in one place; a tool-specific folder holds only what the tool reads
  mechanically (settings, definitions, thin bridges).

**Prove it** by naming the task or trigger, and showing the path an agent would take that misses
the file.

## 6. Timelessness and legends

- **Timeless files stay timeless.** Instruction files, skills, protocols, glossaries and maps
  state what is true for a reader who never saw this session. Test each new sentence: would it
  still be right and necessary if this session had never happened? A date, a person's name,
  "the user said", a quote from chat, a task or finding id, a project-phase name, or "since
  <date>" fails. The fact moves into the file whose subject it is, stated plainly; the
  provenance goes into a dated record.
- Do not put the newest lesson into the most visible file because it is fresh. It goes where its
  subject lives.
- **Closed sets carry a legend.** Wherever a document defines a closed set of values (statuses,
  severities, verdicts, modes), one line per value says what it means and what any qualifier
  after it carries. The test: can the next reader act on a value without asking? A document
  that only uses values defined elsewhere points at that source instead of restating it.

**Prove it** by quoting the dated or personal fragment, or the bare value list.

## 7. Scannability and reader cost

- Judge cost by agent experience, not token count: the agent finds the governing rule fast,
  tells a hard rule from a procedure, sees the same facts as every other agent, and never acts on
  stale state. More words that buy consistency are a good trade; trimming for tokens is not a
  finding.
- No filler: lead-ins, hedges, restatements. Quote the phrase and give the shorter form.
- One shape per entry when a document has repeated entries; tables where rows share columns,
  never for prose; nesting shallow.
- Emphasis is spent, not sprayed: bold or a marker means "notice this", used for that alone. All
  capitals and stacked emphasis are a finding; the reason does the persuading.
- What a reader must not miss (a gap, an exception, a hard rule) sits where it is read first,
  not in a closing line.
- A section much longer than its siblings without cause, or one a reader would skip.

**Prove it** with the line and the shorter or reordered form.

## 8. Truth and hygiene

- Every factual claim (a path, a command, a flag, a symbol, a count, a version, a limit) is
  checked against its source. A claim you could not verify is reported as unverified, never
  assumed.
- Maps of the code are maps, not authority: they anchor on file paths and exported names, never
  line numbers, stay at the altitude of features, boundaries and entry points, and carry a way
  to tell whether they are still current. Completeness is not a goal.
- Every link and relative path resolves.
- No file touched that the intent does not reach; no opportunistic rewording elsewhere.
- Line endings and encoding unchanged (count bytes; a tool's summary is not proof).
- No credentials, tokens or secrets in the text or in examples.

**Prove it** with the claim's anchor and the source that contradicts it.

## Severity

The severity legend is in `report-format.md`. As a rule of thumb for these lenses: wrong
behaviour, a contradiction with a standing rule or a false identifier is Blocking; wrong file,
duplication, overfitting, a broken pointer, an undiscoverable file, a timelessness break or a
missing legend is Material; drift a reader notices but does not misread is Minor.
