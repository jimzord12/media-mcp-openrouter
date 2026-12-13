# Agent exams: design draft

Started 12 Dec 2026 by the Agent exams design session, with the owner. A draft: nothing here is a rule yet.
Status of each part: **Agreed** (the owner said yes), **Proposed** (on the table), **Open** (not discussed yet).

## 1. What it is and the problem it solves (Agreed in outline)

- The factory runs on written sources: a knowledge base (the book), protocols (how agents talk, e.g. `hq`), and playbooks (what a role does in a situation). Agents act on them.
- When an agent gets something wrong, we can't tell why. The source may be wrong or unclear, or the model or effort level may be too weak, or the protocol and the playbook may disagree.
- **Agent exams examine four subjects:** the knowledge base, the agents (model × effort), the protocols, and the playbooks. Each result points at a cause.
- **It serves three purposes, all in scope:**
  1. testing the sources;
  2. choosing the model and effort level for each role;
  3. later, gating an agent before it works.
- **A department of the factory:** it sits in the same company but is loosely coupled to it, and it has standards of its own. It examines only what meets its **admission standards**. It doesn't accept whatever is thrown at it.
- **The four subjects stay separate.** There's no abstract "knowledge" entity over them. A protocol stays a protocol, and a playbook stays a playbook.
- **Modular and reproducible:** a run is defined by versioned parts. Change one part (e.g. the protocol version) and rerun. The failures show what must follow (e.g. the playbooks). Questions can be added or removed without touching anything else.

### Constraints (Agreed, 12 Dec 2026)

- **Subscriptions only.** Models are reached through subscription logins, never through pay-per-token API keys.
- **Examine the agent in its own harness** (Claude Code, Codex, later others). Their system prompts and tools change behaviour, so a raw API call would test the wrong thing. This holds for the judges too.
- **Good enough, not enterprise.** Reuse an off-the-shelf runner where it fits. Where nothing fits, write a thin piece of our own.

### Shape (Agreed, 12 Dec 2026)

- **Names:** *Agent Exams* is the department, and the *exam harness* is its machinery. It is modular and pluggable.
- **A ubiquitous language** (the DDD term for words that mean one thing everywhere), kept in [`glossary.md`](glossary.md). The glossary moves to the harness's root when the harness gets a home in the repository.
- **Ports and adapters:** the harness defines what it accepts (its *ports*). The factory plugs in through an *adapter* of its own. The harness never reads the factory's internals.
- **The knowledge-base port is the *Design Book*:** the documents that say what the project is, how it is designed and how it works, not how to build it. A later *Build Book* would say how to build it. An admission standard: the Design Book's first page names itself an *architecture description*, the ISO/IEC/IEEE 42010 term, so an agent reading it knows at once what kind of document it is.
- **Exams have their own question schema, in JSON** ([proposal](question-schema.md)). The [admission standards](admission-standards.md) are proposed too. The human quizzes (`quiz.toml`) belong to the book's authors and are not reused as they are. They may seed exam questions, after rewriting.
- **Its own private repository (Agreed, 12 Dec 2026),** created when Round 1 is built. The held-out set lives there, out of every book agent's reach. Until then, the design stays in this folder. The ports stay as they are (Design Book, protocol, playbook): they are already generic enough for any project. No more abstraction.
- **We write the questions.** The department owns the exam suites, as an examining board does, not the textbook's author. The source owner may suggest questions, but the department decides. This also keeps the held-out set honest.

## 2. The rounds (Proposed)

| Round | Subject | Examinee gets |
|---|---|---|
| 0 | No-book baseline | The questions only. A question a model answers without the book tests nothing, so it is dropped or rewritten |
| 1 | Knowledge base | The book (or its map), no role |
| 2 | Agents in a role | Role context and scenario questions, easy to very hard |
| 3 | Protocols and playbooks | A faked state. We check what the agent *does* |

## 3. Question types (Proposed)

- Multiple choice, and short answers graded by a judge panel against a rubric (a written marking scheme).
- **Traps:**
  - **False premise:** the question assumes something the book contradicts.
  - **Unanswerable:** the right answer is "the source doesn't say" (e.g. gap G19). This kind tests the most common failure: inventing facts.

## 4. Grading and the matrix (Proposed)

- **A judge panel (Agreed):** by default 3 judges, each a different model, and each run through its own subscription CLI. The panel is configured as a list, so adding a judge means adding one entry. Their verdicts are merged into one final grade. When the judges disagree, the answer goes to a human, and the disagreement is a signal too. The established name is "a panel of LLM judges", or "juries".
- **Repeats are configured too**, not hard-coded (3 by default).

- The matrix is models × effort levels, **3 runs per cell**, plus the no-book baseline.
- A **held-out question set**, hidden from whoever edits the source, so the source isn't tuned to the test.
- **The answer key stays out of the examinee's reach.** Inside the factory, HQ asks, grades and keeps the key (`hq exam …`).

### From the consolidation session (Proposed, 12 Dec 2026)

- **Item analysis per question:** difficulty (how many settings pass it) and discrimination (strong settings pass, weak ones fail). Flag questions that every setting fails (the question or the source is wrong) and questions that every setting passes (too easy, or answerable without the source).
- **Judge:** short answers are graded against a rubric by a different model than the examinee. Calibrate the judge first: the owner grades about 20 answers by hand, then we check that the judge agrees.
- **Each result records:** the source version (commit), the question ID, the model, the effort, the run number, the verdict and a trace link. Without the source version, results across edits mean nothing.
- **Traps score separately:** a confident wrong answer to an unanswerable question counts as "invented a fact", which is worse than a plain miss.
- **A bounded context:** the department has a published language (question set, run, verdict, admission standard). Others talk to it only in that language, which keeps it loosely coupled.

## 5. The feedback loop into the sources (Proposed, 12 Dec 2026)

- **The report reads by section.** Each failing question gets the diagnosis verdict (source fault, model line, ambiguous, tests nothing), rolled up to the book's sections.
- **Two kinds of fault, two owners:**
  - A **source fault** goes back to the book's author role, through the Playbook's "send back" result.
  - A **question fault** goes back to the Examiner. Signs of one: the judges disagree, the runs are inconsistent with no pattern, or the no-book baseline passes.
- **What the author sees (Agreed, 13 Dec 2026):** for public questions, the question and the wrong answers. For held-out questions, only the section and the kind of failure (e.g. "1.8: invented a fact"), so the book isn't fixed to the test.
- **Pass criteria are configured,** not hard-coded. Example: no section with a source fault, and no invented fact on an unanswerable trap.
- **Rounds are limited** (e.g. 3), as the factory's other loops are. Then the owner decides at Verdict Review: accept, accept with known issues, or keep working.

- Risk (consolidation session): once a source can fail admission or an exam, someone must own acting on the fail: the author session, or the owner. Otherwise the report goes unread.

## 6. The interface (Proposed: a CLI, and a plugin for the factory)

- **The harness's own CLI** works without the factory, e.g. `exams run --design-book <path>@<commit> --suite <suite>`. It returns a report as JSON, and the traces.
- **The factory plugs it in as a plugin** (the host calls it through a port the host defines):
  - Installed on the factory host with one command (e.g. `jzf plugin add agent-exams@<version>`). The plugin brings its own environment check, and its manifest declares the Steps it offers and the port version it speaks.
  - **It offers a Stage, "Book Exam" (Agreed, 12 Dec 2026),** not a single Step. A machine Step is plain code with no AI, by the book's definition, and an exam runs agents. A Stage is "a part of a Phase that catches one kind of problem", and this one catches a book that agents misread. In version 1 its Steps are fixed:
    1. **Exam Writing** (the Examiner): writes or updates the suite from the book and its open questions.
    2. **Exam Sitting** (the harness): runs the matrix, and the judge panel grades.
    3. **Verdict Review** (an owner Step): the owner reads the report, settles judge disagreements, and accepts or sends the book back.
  - Where it sits: in Planning, after the Design Book is written and before Slicing. A fail goes back to the book.
  - It all runs on the trusted side, outside the agents' containers, so neither the key nor the held-out set reaches an author.
  - **Optional:** a Playbook without that Stage runs the same as today. Adding or removing the plugin changes the flow graph by one node.
- **Roles of the department (Agreed, 12 Dec 2026):** the **Examiner** writes the exams, and the **Judge** grades answers against rubrics (a panel is several Judges on different models). They are the department's roles, not the factory's.
  - The future visual editor of the factory would edit the same Playbook graph.

## 7. Recommended tools (Runner Agreed 12 Dec 2026: Inspect AI)

- **No framework runs subscription CLIs out of the box for Q&A.** So we use an off-the-shelf runner, and write only a thin wrapper that runs each CLI headless as "the model".
- **The CLIs (headless on a subscription):**

  | CLI | Headless | Login for scripts | Trace | Model and effort |
  |---|---|---|---|---|
  | Claude Code | `claude -p` | `claude setup-token` gives a 1-year token | `--output-format stream-json`: every message and tool call | `--model`, `--effort` |
  | Codex | `codex exec` | The ChatGPT login file (one copy per job stream) | `--json` events | `-m`, `model_reasoning_effort` |
  | Antigravity (`agy`) | `agy -p`, with bugs reported | A cached sign-in. Unproven in Docker | JSON and a transcript file | A model setting |

  Gemini CLI stopped serving subscription logins in June 2026, and `agy` replaced it.
- **Runner for Q&A (recommended): Inspect AI with a custom model provider** (`@modelapi`) that shells out to the CLI.
  - Its repeats, grouped scores, judge graders and log viewer stay off the shelf.
  - Its built-in Claude Code mode (inspect_swe) doesn't fit: it routes model calls back through Inspect, which needs an API key.
  - Runner-up: promptfoo with a Python provider per CLI. OpenAI has owned it since March 2026.
- **Scenario runs (later): Harbor**, Terminal-Bench's framework. Its Claude Code and Codex agents already accept subscription logins inside containers, and it records traces.
- **Judges** run through the same CLIs, with tools off and a fixed system prompt, to cut the harness's noise.
- **Throttle:** run serially or a few at a time. Each subscription has a 5-hour window and weekly caps. Record usage from each trace.
- **Terms of service (checked live, 12 Dec 2026):**
  - Anthropic: 🟢 `claude -p` with your own token, for your own evals, is fine, and it draws from the plan's limits. Personal Agent SDK use on your own plan is supported too.
  - OpenAI: 🟡 documented for "trusted private automation", with API keys recommended. **Never in CI of a public repository** (this one is public), so exams run on the owner's machine or a private runner.
  - Google: 🟡 headless `agy` has been permitted since 1 Dec 2026, including from another harness. The risks are its open headless bugs and some wrongful suspensions.
- **Inspect gives the judge panel for free:** `model_graded_qa` takes a list of grader models and decides by strict majority. This is a strong reason to choose it.
- Sources and what is still unsettled: [`research-gaps.md`](research-gaps.md), with a live retry on 12 Dec 2026.

### First research (12 Dec 2026, before the subscription constraint)

- Use an established open-source eval runner and trace store. We write only the thin protocol, the admission standards and the playbooks.
- **Research result (12 Dec 2026), recommended:**
  - **Runner: Inspect AI** (MIT, UK AI Security Institute, released weekly), with **inspect_swe** to run Claude Code inside its sandbox.
  - **Traces: Inspect's own `.eval` logs.** They record every model call, tool call and judge explanation, and need no server. Add self-hosted Langfuse (MIT) only if we want cross-run dashboards later.
  - The OpenTelemetry GenAI conventions are still in development. Don't build on them yet.

  | Our need | Inspect feature |
  |---|---|
  | Matrix of models × effort | `eval-set` with `--reasoning-effort`; OpenRouter is built in |
  | 3 runs per cell | `epochs=3` |
  | Multiple choice / short answer | `multiple_choice()` + `choice()` / `model_graded_qa` with a rubric and a separate grader model |
  | Traps | A rubric or a custom scorer that rewards "the source doesn't say" |
  | No-book baseline | A task argument, e.g. `-T book=false` |
  | Results by book section | `section` in the sample's metadata, then a grouped metric |
  | Protocols and playbooks | A Docker sandbox per sample with a faked state. A fake CLI logs the commands, and a scorer checks the tool calls or the end state |
  | Key out of reach | The `target` stays on the host. It is never copied into the sandbox |

- **Question format:** keep mdbook-quiz TOML as the authoring source, and convert it to Inspect `Sample` JSONL. Trap type, rubric and section go in `metadata`.
- **Runner-up:** promptfoo (YAML only, simpler). Its sandboxing is weaker, and OpenAI agreed to buy it in March 2026.
- **Risks:**
  - It brings a Python toolchain into a TypeScript repository.
  - Inspect changes fast, so pin the versions.
  - inspect_swe's Claude Code isn't exactly stock Claude Code: check a few cases against a real headless run.
  - The judge drifts: pin it and calibrate it.
  - The matrix gets expensive.
- Caveat: some of the official docs couldn't be opened during the research. Check the exact API names before building.

## 8. Cost and timing (Proposed, 13 Dec 2026)

- The consolidation session's view: **design all of it now, build only Round 1 soon.** Round 1 needs no factory, because the teaching book's `quiz.toml` files can be converted. The `hq exam` gate, the Round 2 role exams and the Round 3 scenarios wait until after the walking skeleton, because they need HQ and real roles.
- Its tool lean, still to verify: one runner if one fits. Otherwise promptfoo for Rounds 1–2 and Inspect AI for Round 3, plus Langfuse or the OpenTelemetry GenAI conventions for traces. Claude Code's `claude plugin eval` is worth a look for the skills side.

- **On subscriptions, the cost is usage windows, not money.** A rough size for one full exam:
  - 40 questions × 9 settings (7 Claude, 2 Codex) × 3 runs ≈ 1,080 examinee runs.
  - The no-book baseline on 2 settings ≈ 240 more.
  - About 13 short answers × 11 settings × 3 runs × 3 judges ≈ 1,300 judge calls.
  - About 2,600 headless calls in all: days of 5-hour windows, not hours.
- **So the rule (Proposed, 13 Dec 2026): three run profiles, configured.**

  | Profile | When | What runs |
  |---|---|---|
  | **Full** | Once per Design Book version sent to Verdict Review | The whole matrix, 3 runs, every question |
  | **Quick** | Between rounds of fixes | Only the failed sections' questions, on 1 strong and 1 cheap setting, 3 runs |
  | **Baseline** | Once per question version (the result is kept) | The questions without the book |

- **A throttle per subscription:** a cap on calls per window. The harness pauses when it is reached and resumes in the next window. Check that Inspect's eval sets resume only unfinished work.

## 9. Open questions

- What the admission standards require of each subject.
- The merge rule for the judge panel: majority vote, or mean score.

## Later ideas (not now)

- **Meta-judges:** a judge that grades the judges. A new research area; kept only as an idea.
