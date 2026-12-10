# Form Check of Repair Milestone 3, pass 1: the report

Reviewed commit 2c7b1c1. Verdict: **FINDINGS**. Five material, four minor, three notes. Condensed by the Team lead; anchors as the Reviewer gave them.

## Material

- **R1-1** release.md:185, :192; manager.md:75, :125, :141; GLOSSARY.md:51, :187; release-engineer.md:10, :15. The Factory Core makes an owner gate depend on "the project's decision rights", which the factory never defines, and "grant in advance" has no glossary entry. The grant is a new kind of project choice, but no Project Choices Template row was added (template:9, GLOSSARY.md:10). Fix: a glossary term for the grant, a template row naming where a project records it, and this project's row pointing to decision-rights "Pre-approved".
- **R1-2** decision-rights.md:62 contradicts release.md:169 and :21: "follows Deploy Approval's yes, the owner's or the one given in advance" reads as if the grant itself were a yes, while release.md:169 says a grant is no yes for any version. decision-rights.md:53 and claude-code.md:95 blur the same line. Fix: the merge follows the deploy's yes for its version, the owner's or the Manager's; one name for the grant.
- **R1-3** release.md:186-192 against decision-rights.md:63. The settled "floor" is not stated: Deploy Decision does not say a grant may add limits, and the Manager's written reasons cover the danger tests but not the owner's limit (money, real users' data). "Touches real users' data" is wider than "migrates or rewrites live users' data", and the files say "real" and "live". Fix: a grant may set limits of its own; a deploy meeting one goes to the owner, and the reasons cover them; one word for the users' data.
- **R1-4** decision-rights.md:63: a dated chat quote in a standing-rule file; no other entry carries one. Fix: state the grant without the date or quote; provenance in the Friction Report or OWNER-PREFERENCES.md.
- **R1-5** claude-code.md:95 links "What auto mode refuses" for the merge into `main`, but that section names only `curl` and force pushes. Fix: add the merge refusal, and what to do, to that section.

## Minor

- **R1-6** decision-rights.md:50, :53, :63: the deploy exception is said three times, and :53 and :63 restate Deploy Decision's dangerous-or-unsure rule. Fix: :50 and :53 point; the limit once, at :63.
- **R1-7** release.md:180: Deploy Decision's Run by omits the "unsure" case of :191.
- **R1-8** release.md:62 and :147: these Purposes still name the owner as the decider, though :115 was made neutral.
- **R1-9** claude-code.md:59: "needs its own link" does not say who makes it, the setup script or the session.

## Notes

- Whether the Manager's deploy yes is listed in the closing report as a decision on the owner's behalf is left to inference (release.md:315, manager.md:128, decision-rights.md:43).
- claude-code.md:115 still lists the setup script's start as not yet verified; outside the diff.
- The profile's line 22 restates the role file's line 15; older than this change.

## Works well

The Deploy Decision bullets (reason, four tests, unsure goes to the owner, written reasons); the hollow-marker updates; "the decision moves, not the hands" in the mechanics file, not the factory.

Friction the Reviewer met: its profile has no shell, so the PATH order and line endings could not be checked.
