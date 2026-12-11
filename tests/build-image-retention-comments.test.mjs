import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Tests for TASK-65.1's Task Contract, Q5 and Q6 (spec 4.1, R4): every comment in release.yml and in
// scripts/prune-build-images.mjs that states the prune rule says the versions it deletes are "beyond the
// newest five and older than 30 days" ("beyond the newest KEEP and older than 30 days" in the script's
// function comments). The check is a function of a file's text and its comment marker that returns its
// problems; it is asserted clean on the real files and shown failing on broken texts.

const repoRoot = fileURLToPath(new URL('..', import.meta.url));
const read = (...parts) => readFileSync(join(repoRoot, ...parts), 'utf8');

const WORKFLOW_TEXT = read('.github', 'workflows', 'release.yml');
const SCRIPT_TEXT = read('scripts', 'prune-build-images.mjs');

const PHRASE = 'beyond the newest five and older than 30 days';
const AGE = ' and older than 30 days';

// The runs of consecutive comment lines in `text`, each as { start, end, joined }: `start` and `end` are the
// indexes of its first and last lines, `joined` its lines' texts joined with one space, whitespace runs
// collapsed, trimmed. A comment line is one whose first characters after any spaces and tabs are `marker`;
// its text is what follows the marker.
function commentRuns(text, marker) {
  const runs = [];
  let current = null;
  text.split(/\r?\n/).forEach((line, index) => {
    const rest = line.replace(/^[ \t]*/, '');
    if (rest.startsWith(marker)) {
      if (current === null) {
        current = { start: index, end: index, texts: [] };
        runs.push(current);
      }
      current.end = index;
      current.texts.push(rest.slice(marker.length));
    } else {
      current = null;
    }
  });
  return runs.map(({ start, end, texts }) => ({ start, end, joined: texts.join(' ').replace(/\s+/g, ' ').trim() }));
}

// One problem for each "beyond the newest five" or "beyond the newest KEEP", in any case, in a run's joined
// text that is not directly followed by " and older than 30 days".
function checkRetentionComments(text, marker) {
  const problems = [];
  for (const { start, joined } of commentRuns(text, marker)) {
    for (const match of joined.matchAll(/beyond the newest (?:five|keep)/gi)) {
      const after = joined.slice(match.index + match[0].length, match.index + match[0].length + AGE.length);
      if (after.toLowerCase() !== AGE) problems.push(`the comment from line ${start + 1}: "${match[0]}" not followed by "${AGE.trim()}"`);
    }
  }
  return problems;
}

const countPhrase = (joined) => joined.toLowerCase().split(PHRASE).length - 1;

// The comment run that ends on the line just before the first line, not a comment, that defines `name`.
function commentAbove(text, name) {
  const lines = text.split(/\r?\n/);
  const definition = lines.findIndex(
    (line) => !line.trim().startsWith('//') && new RegExp(`\\b(?:function\\s+${name}\\s*\\(|${name}\\s*=)`).test(line),
  );
  assert.ok(definition > 0, `the script defines ${name}`);
  return commentRuns(text, '//').find(({ end }) => end === definition - 1);
}

// --- The real files ---

test('Q6: release.yml states the prune rule with the 30-day age, in its header and in the prune step', () => {
  assert.deepEqual(checkRetentionComments(WORKFLOW_TEXT, '#'), []);
  const total = commentRuns(WORKFLOW_TEXT, '#').reduce((sum, { joined }) => sum + countPhrase(joined), 0);
  assert.ok(total >= 2, `release.yml's comments hold "${PHRASE}" ${total} times, not at least twice`);
});

test("Q6: the script's comments state the prune rule with the 30-day age, and its header holds the full phrase", () => {
  assert.deepEqual(checkRetentionComments(SCRIPT_TEXT, '//'), []);
  const [first] = commentRuns(SCRIPT_TEXT, '//');
  assert.equal(first?.start, 0, 'the script starts with a comment');
  assert.ok(countPhrase(first.joined) >= 1, `the header comment does not hold "${PHRASE}"`);
});

test('Q5: the comments above selectForDeletion and pruneBuildImages say "beyond the newest KEEP and older than 30 days"; the first names the throw for a now that is not finite', () => {
  for (const name of ['selectForDeletion', 'pruneBuildImages']) {
    const comment = commentAbove(SCRIPT_TEXT, name);
    assert.ok(comment, `no comment directly above ${name}`);
    assert.ok(
      comment.joined.toLowerCase().includes('beyond the newest keep and older than 30 days'),
      `the comment above ${name} does not say "beyond the newest KEEP and older than 30 days": ${comment.joined}`,
    );
  }
  assert.match(commentAbove(SCRIPT_TEXT, 'selectForDeletion').joined, /finite/i, 'the comment above selectForDeletion does not name a now that is not finite');
});

// --- The check can fail ---

test('Q6 (a): each real file with every "older" made "newer" breaks the rule', () => {
  for (const [label, text, marker] of [
    ['release.yml', WORKFLOW_TEXT, '#'],
    ['the script', SCRIPT_TEXT, '//'],
  ]) {
    // The guard is on the joined comment texts, as Q6 reads them, so a phrase split across comment lines
    // (Q5) counts, and the test cannot pass on a file whose comments never held the phrase.
    const held = commentRuns(text, marker).reduce((sum, { joined }) => sum + countPhrase(joined), 0);
    assert.ok(held > 0, `${label}'s comments hold "${PHRASE}"`);
    const broken = text.split('older').join('newer');
    assert.ok(checkRetentionComments(broken, marker).length > 0, label);
  }
});

test('Q6 (b) to (f): a split phrase is found, a non-comment line ends a run, KEEP counts, and only comments are read', () => {
  // (b) The phrase split across two comment lines, without the age.
  assert.ok(checkRetentionComments('# deletes the versions beyond the newest\n# five, never a version-tagged one\n', '#').length > 0, '(b)');
  // (c) A line that is not a comment ends the run, so the age on the next comment does not count.
  assert.ok(checkRetentionComments('# beyond the newest five\nname: x\n# and older than 30 days\n', '#').length > 0, '(c)');
  // (d) The script's form, "beyond the newest KEEP", without the age.
  assert.ok(checkRetentionComments('  // picks the build versions beyond the newest KEEP, oldest first\n', '//').length > 0, '(d)');
  // (e) The full phrase split across comment lines, with extra spaces, is clean.
  assert.deepEqual(checkRetentionComments('# beyond the newest five and older\n#   than 30 days\n', '#'), [], '(e)');
  // (f) Not a comment.
  assert.deepEqual(checkRetentionComments('run: echo beyond the newest five\n', '#'), [], '(f)');
});
