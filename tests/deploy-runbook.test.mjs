import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { verifyAttestation } from '../scripts/northflank-deploy.mjs';

// Tests for TASK-25.8: docs/DEPLOY.md, the setup runbook (spec 4.2). It copies names that release.yml and the
// deploy script own, so each check below reads them from there, never from a list of its own. Each check is a
// function of the runbook's text that returns its problems; the clean runbook has none, and each check is also
// shown failing on a broken copy of the runbook's text.

const repoRoot = fileURLToPath(new URL('..', import.meta.url));
const read = (...parts) => readFileSync(join(repoRoot, ...parts), 'utf8');

const RUNBOOK = read('docs', 'DEPLOY.md');
const WORKFLOW_TEXT = read('.github', 'workflows', 'release.yml');
const WORKFLOW = parse(WORKFLOW_TEXT);
const SPEC = read('docs', 'specs', 'v1-shared-service', 'spec.md');
const CHECK_SOURCE = read('shared', 'src', 'db', 'check.ts');

const FORBIDDEN = ['DATABASE_ALLOW_PLAINTEXT', 'UPLOAD_STORAGE_ALLOW_MEMORY'];
const CHECK_COMMAND = 'node dist/db/migrate.js --check';
const IMAGE = 'ghcr.io/<lower-case owner>/media-mcp@sha256:<digest>';
// The placeholders the runbook writes in the verification command, one per value the deploy script fills in.
const PLACEHOLDER_CONFIG = {
  image: 'ghcr.io/<lower-case owner>/media-mcp',
  repository: '<owner>/<repo>',
  version: '<version>',
  commit: '<commit>',
};
const PLACEHOLDER_DIGEST = 'sha256:<digest>';
const PRE_LAUNCH_REF = 'refs/heads/batch/<name>';
const PRE_LAUNCH_COMMIT = '<Release Candidate commit>';
// Hosts the runbook may name in a URL: none today. A documentation host would be added here.
const DOC_HOSTS = [];
// Bare host names the runbook may hold: the registry, named only with a placeholder path.
const BARE_HOSTS = ['ghcr.io'];

// The lines of the section under the heading that equals `heading`, up to the next heading of the same or a
// higher level.
function section(text, heading) {
  const lines = text.split(/\r?\n/);
  const start = lines.findIndex((line) => line.trim() === heading);
  if (start < 0) return [];
  const level = heading.match(/^#+/)[0].length;
  const end = lines.findIndex((line, index) => {
    if (index <= start) return false;
    const match = /^(#+)\s/.exec(line);
    return match !== null && match[1].length <= level;
  });
  return lines.slice(start + 1, end < 0 ? lines.length : end);
}

// The body rows of the first Markdown table in `lines`, each as its trimmed cells.
function tableRows(lines) {
  const isRow = (line) => line.trim().startsWith('|');
  const start = lines.findIndex(isRow);
  if (start < 0) return [];
  const end = lines.findIndex((line, index) => index > start && !isRow(line));
  const rows = lines.slice(start, end < 0 ? lines.length : end).map((line) =>
    line
      .trim()
      .replace(/^\||\|$/g, '')
      .split('|')
      .map((cell) => cell.trim()),
  );
  return rows.slice(2);
}

const codeName = (cell) => /^`([^`]+)`$/.exec(cell)?.[1] ?? null;

// --- The names release.yml owns ---

function workflowNames(workflowText) {
  const names = (kind) => new Set([...workflowText.matchAll(new RegExp(`\\b${kind}\\.([A-Z][A-Z0-9_]*)`, 'g'))].map((m) => m[1]));
  return { secrets: names('secrets'), vars: names('vars') };
}

// The SCREAMING_CASE names the runbook gives as a GitHub secret or variable: the first column of the
// Environment's table, the list of the secrets' row, `gh secret set` and `gh variable set`, and "Environment
// secret `X`".
function runbookGitHubNames(text) {
  const names = new Set();
  for (const row of tableRows(section(text, '### The `production` Environment'))) {
    const name = codeName(row[0]);
    if (name !== null) names.add(name);
  }
  for (const line of section(text, "### The `production` Environment's secrets")) {
    const match = /^\s*-\s+`([A-Z][A-Z0-9_]*)`\s*$/.exec(line);
    if (match) names.add(match[1]);
  }
  for (const match of text.matchAll(/gh (?:secret|variable) set ([A-Z][A-Z0-9_]*)/g)) names.add(match[1]);
  for (const match of text.matchAll(/Environment secret `([A-Z][A-Z0-9_]*)`/g)) names.add(match[1]);
  return names;
}

function checkGitHubNames(text) {
  const problems = [];
  const { secrets, vars } = workflowNames(WORKFLOW_TEXT);
  const table = new Set(
    tableRows(section(text, '### The `production` Environment'))
      .map((row) => codeName(row[0]))
      .filter((name) => name !== null),
  );
  for (const name of [...secrets, ...vars]) {
    if (!table.has(name)) problems.push(`missing from the Environment's table: ${name}`);
  }
  for (const name of runbookGitHubNames(text)) {
    if (!secrets.has(name) && !vars.has(name)) problems.push(`not a secret or variable of release.yml: ${name}`);
  }
  if (!text.includes('`production`')) problems.push('the Environment production is not named');
  return problems;
}

// --- The dispatch inputs ---

function checkInputs(text) {
  const problems = [];
  const inputs = WORKFLOW.on.workflow_dispatch.inputs;
  const rows = new Map(
    tableRows(section(text, '### The dispatch inputs'))
      .filter((row) => codeName(row[0]) !== null)
      .map((row) => [codeName(row[0]), row[1]]),
  );
  for (const [name, input] of Object.entries(inputs)) {
    if (!rows.has(name)) {
      problems.push(`input missing: ${name}`);
      continue;
    }
    for (const option of input.options ?? []) {
      if (!rows.get(name).includes(`\`${option}\``)) problems.push(`option missing: ${name} ${option}`);
    }
    if (input.type === 'choice' && input.default !== undefined && !rows.get(name).includes(`\`${input.default}\` when left out`)) {
      problems.push(`default missing: ${name}`);
    }
  }
  for (const name of rows.keys()) {
    if (!Object.hasOwn(inputs, name)) problems.push(`not an input of release.yml: ${name}`);
  }
  return problems;
}

// --- The attestation verification ---

async function scriptVerifyArgs() {
  let captured = null;
  const deps = {
    gh: async (args) => {
      captured = args;
      return { status: 0 };
    },
    sleep: async () => {},
    out: () => {},
    err: () => {},
  };
  const result = await verifyAttestation(PLACEHOLDER_CONFIG, PLACEHOLDER_DIGEST, deps);
  assert.equal(result.ok, true, 'the deploy script ran its verification with the fake gh');
  return captured;
}

const verifyLines = (text) => text.split(/\r?\n/).filter((line) => line.trim().startsWith('gh attestation verify'));
const flagsOf = (line) => [...line.matchAll(/(?:^|\s)(--[a-z-]+)/g)].map((m) => m[1]);

function checkVerification(text, args) {
  const problems = [];
  const rollback = ['gh', ...args].join(' ');
  const preLaunchArgs = [...args];
  preLaunchArgs[preLaunchArgs.indexOf('--source-ref') + 1] = PRE_LAUNCH_REF;
  preLaunchArgs[preLaunchArgs.indexOf('--source-digest') + 1] = PRE_LAUNCH_COMMIT;
  const preLaunch = ['gh', ...preLaunchArgs].join(' ');
  const lines = verifyLines(text).map((line) => line.trim());
  if (!lines.includes(rollback)) problems.push("rollback's verification command is not the deploy script's");
  if (!lines.includes(preLaunch)) problems.push("the Release Candidate's verification is not rollback's command with the Batch Branch's ref and commit");
  const flags = args.filter((arg) => arg.startsWith('--'));
  for (const line of lines) {
    if (flagsOf(line).join(' ') !== flags.join(' ')) problems.push(`a verification line with other flags: ${line}`);
  }
  if (!section(text, "### Verify the Release Candidate's image").some((line) => line.trim() === preLaunch)) {
    problems.push("the pre-launch row's section does not hold its verification");
  }
  return problems;
}

// --- The forbidden variables and the connection check ---

function checkForbidden(text) {
  const problems = [];
  const sentences = text.split(/(?<=[.!?])\s+|\r?\n/);
  for (const name of FORBIDDEN) {
    const forbids = sentences.some((s) => /\bnever\b/i.test(s) && s.includes(`\`${name}\``) && s.includes('Northflank'));
    if (!forbids) problems.push(`not forbidden on Northflank with "never": ${name}`);
    if (new RegExp(`${name}\\s*=`).test(text)) problems.push(`given a value: ${name}`);
  }
  return problems;
}

function connectionClasses() {
  const union = /export type ConnectionCheckFailure =([^;]+);/.exec(CHECK_SOURCE);
  assert.ok(union, 'check.ts declares ConnectionCheckFailure');
  return [...union[1].matchAll(/'([a-z_]+)'/g)].map((m) => m[1]);
}

function checkConnection(text) {
  const problems = [];
  const lines = section(text, '### Connection check');
  const body = lines.join('\n');
  if (!lines.some((line) => line.trim() === CHECK_COMMAND)) problems.push('the command is not on a line of its own');
  if (!body.includes('`media-mcp-migrate`')) problems.push('the job is not named');
  if (!body.includes('`SUCCESS`')) problems.push('SUCCESS is not named');
  if (!/```text\nconnected\n0 applied\n```/.test(body)) problems.push('the two expected lines are not a block of their own');
  if (!body.includes('`connection check failed: <class>`')) problems.push('the failure line is not named');
  const rows = new Set(tableRows(lines).map((row) => codeName(row[0])));
  for (const name of connectionClasses()) {
    if (!rows.has(name)) problems.push(`failure class missing: ${name}`);
  }
  return problems;
}

// --- The order of the steps, the smoke user and the image ---

function specSteps() {
  return tableRows(section(SPEC, '#### The setup runbook, `docs/DEPLOY.md`')).map((row) => [row[0], row[1]]);
}

function checkSteps(text) {
  const ours = tableRows(section(text, '## The steps, in Release order')).map((row) => [row[0], row[1]]);
  const theirs = specSteps();
  assert.ok(theirs.length >= 8, 'the spec has its runbook table');
  return JSON.stringify(ours) === JSON.stringify(theirs) ? [] : ['the steps are not the spec rows, in its order, with who'];
}

function checkSmokeUserAndImage(text) {
  const problems = [];
  if (!text.includes(`-d '{"label":"smoke"}'`)) problems.push('the smoke user is not created with the label smoke');
  if (!text.includes('`PUBLIC_ORIGIN`') || !/same origin as the Environment secret `SERVICE_PUBLIC_ORIGIN`/i.test(text)) {
    problems.push('PUBLIC_ORIGIN is not tied to SERVICE_PUBLIC_ORIGIN');
  }
  if (!text.split(/\r?\n/).some((line) => line.trim() === IMAGE)) problems.push('the image name is not given on a line of its own');
  return problems;
}

// --- No identifier ---

function checkNoIdentifier(text) {
  const problems = [];
  for (const match of text.matchAll(/\b[a-z][a-z0-9+.-]*:\/\/(\S*)/gi)) {
    const rest = match[1];
    const host = rest.split(/[/`"')\]>\s]/)[0];
    const placeholder = rest.startsWith('<');
    const registry = /^ghcr\.io\/</.test(rest);
    if (!placeholder && !registry && !DOC_HOSTS.includes(host)) problems.push(`URL host: ${match[0]}`);
  }
  for (const match of text.matchAll(/\b(?:[a-z0-9-]+\.)+(?:com|net|org|io|app|run|dev|cloud|co|ai|eu|uk)\b/gi)) {
    if (!BARE_HOSTS.includes(match[0].toLowerCase()) && !DOC_HOSTS.includes(match[0].toLowerCase())) {
      problems.push(`host name: ${match[0]}`);
    }
  }
  if (/sha256:[0-9a-f]/i.test(text)) problems.push('a sha256 value');
  if (/\b[0-9a-f]{32,}\b/i.test(text)) problems.push('a long hex run');
  for (const match of text.matchAll(/[A-Za-z0-9+/_=-]{24,}/g)) {
    if (/[A-Z]/.test(match[0]) && /[a-z]/.test(match[0]) && /[0-9]/.test(match[0])) problems.push(`token-shaped: ${match[0]}`);
  }
  if (/\b(?:mmcp|gh[pousr]|github_pat)_[A-Za-z0-9_]{6,}/.test(text)) problems.push('a token prefix');
  if (/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/i.test(text)) problems.push('a UUID');
  if (/\b\d{1,3}(?:\.\d{1,3}){3}\b/.test(text)) problems.push('an IP address');
  if (/[\w.+-]+@[\w-]+\.[\w.-]+/.test(text)) problems.push('an email address');
  if (/-----BEGIN /.test(text)) problems.push('a PEM block');
  return problems;
}

// --- The build images' retention (TASK-65.1, Q7 and Q8) ---

const RETENTION_LINE = "git ls-remote --heads origin 'batch/*'";
const IMAGE_HEADING = "### The service's image";
const VERIFY_HEADING = "### Verify the Release Candidate's image";
const IMAGE_SENTENCES = [
  'A `build-<SHA>` image is kept for at least 30 days after its build',
  "When a Release's deploy is more than 30 days after the Release Candidate's push run, the Release Engineer verifies the newest Release Candidate image again and uses that digest for the connection check.",
];
const VERIFY_SENTENCES = [
  "checks that each one's `scripts/prune-build-images.mjs` has the 30-day rule",
  'A branch without the rule is a failing item, for the Manager.',
  'Until `main` has the fix',
  'never by merging `main` alone',
  'the push of that merge would itself run the old prune',
  'Once `main` has the fix, merging `main` is enough',
];

// A section's lines joined with one space, every run of whitespace collapsed to one space.
const sectionText = (text, heading) => section(text, heading).join(' ').replace(/\s+/g, ' ');

function checkRetention(text) {
  const problems = [];
  const image = sectionText(text, IMAGE_HEADING);
  for (const sentence of IMAGE_SENTENCES) {
    if (!image.includes(sentence)) problems.push(`missing from ${IMAGE_HEADING}: ${sentence}`);
  }
  const verifyLines = section(text, VERIFY_HEADING);
  if (!verifyLines.some((line) => line.trim() === RETENTION_LINE)) {
    problems.push(`the command ${RETENTION_LINE} is not on a line of its own in ${VERIFY_HEADING}`);
  }
  const verify = sectionText(text, VERIFY_HEADING);
  for (const sentence of VERIFY_SENTENCES) {
    if (!verify.includes(sentence)) problems.push(`missing from ${VERIFY_HEADING}: ${sentence}`);
  }
  return problems;
}

// --- The runbook as it is ---

test('C2: every secret and variable release.yml reads is in the runbook, and every one the runbook gives is in release.yml', () => {
  assert.deepEqual(checkGitHubNames(RUNBOOK), []);
  const { secrets, vars } = workflowNames(WORKFLOW_TEXT);
  assert.deepEqual([...vars], ['RELEASE_ACTORS'], 'release.yml reads one variable');
  assert.equal(secrets.size, 6, 'release.yml reads six secrets');
});

test('C2: every dispatch input of release.yml, with each allowed value, is in the runbook', () => {
  assert.deepEqual(checkInputs(RUNBOOK), []);
});

test("C2: the verification commands are the deploy script's argument list, and release.yml's flags match it", async () => {
  const args = await scriptVerifyArgs();
  assert.deepEqual(checkVerification(RUNBOOK, args), []);
  const workflowLines = verifyLines(WORKFLOW_TEXT);
  assert.ok(workflowLines.length >= 2, 'release.yml verifies in its build jobs');
  for (const line of workflowLines) {
    assert.deepEqual(flagsOf(line.trim()), args.filter((arg) => arg.startsWith('--')));
  }
});

test('C3: the opt-outs are forbidden on Northflank, and the connection check names its command, lines and classes', () => {
  assert.deepEqual(checkForbidden(RUNBOOK), []);
  assert.deepEqual(checkConnection(RUNBOOK), []);
});

test("C1: the steps are the spec's runbook rows, in its order, with who does each", () => {
  assert.deepEqual(checkSteps(RUNBOOK), []);
});

test('the smoke user is created with the label smoke, PUBLIC_ORIGIN is tied to SERVICE_PUBLIC_ORIGIN, the image is named by digest', () => {
  assert.deepEqual(checkSmokeUserAndImage(RUNBOOK), []);
});

test('C4: the runbook holds no identifier, address, digest or secret', () => {
  assert.deepEqual(checkNoIdentifier(RUNBOOK), []);
});

test("Q7, Q8 (TASK-65.1): a build image is kept 30 days, and the Release Candidate's image is checked against the other Batch Branches' prune", () => {
  assert.deepEqual(checkRetention(RUNBOOK), []);
});

// --- Each check fails on a broken copy ---

const broken = (from, to) => {
  assert.ok(RUNBOOK.includes(from), `the runbook holds ${from}`);
  return RUNBOOK.split(from).join(to);
};

test('a broken copy: a missing secret, an unknown secret, a misspelt variable', () => {
  assert.ok(checkGitHubNames(broken('`NORTHFLANK_JOB_ID`', '`NORTHFLANK_JOB`')).some((p) => p.includes('missing') && p.includes('NORTHFLANK_JOB_ID')));
  assert.ok(checkGitHubNames(`${RUNBOOK}\n\`gh secret set EXTRA_TOKEN --env production\`\n`).some((p) => p.includes('EXTRA_TOKEN')));
  assert.ok(checkGitHubNames(broken('gh variable set RELEASE_ACTORS', 'gh variable set RELEASE_ACTOR')).includes('not a secret or variable of release.yml: RELEASE_ACTOR'));
});

test('a broken copy: a missing input, a missing option, a missing default, an extra input', () => {
  assert.ok(checkInputs(broken('| `since` |', '| since |')).includes('input missing: since'));
  assert.ok(checkInputs(broken('`smoke` or `logs`', 'or `logs`')).includes('option missing: mode smoke'));
  assert.ok(checkInputs(broken('`full` when left out', 'full when left out')).includes('default missing: checks'));
  assert.ok(checkInputs(broken('| `since` |', '| `version` | x | x |\n| `since` |')).includes('not an input of release.yml: version'));
});

test('a broken copy: another source ref, a dropped flag, flags out of order, a pre-launch line without the branch ref', async () => {
  const args = await scriptVerifyArgs();
  assert.ok(checkVerification(broken('--source-ref refs/tags/<version>', '--source-ref <version>'), args).length > 0);
  assert.ok(checkVerification(broken(' --source-digest <commit>', ''), args).length > 0);
  assert.ok(
    checkVerification(
      broken(
        '--repo <owner>/<repo> --signer-workflow <owner>/<repo>/.github/workflows/release.yml',
        '--signer-workflow <owner>/<repo>/.github/workflows/release.yml --repo <owner>/<repo>',
      ),
      args,
    ).some((p) => p.startsWith('a verification line with other flags')),
  );
  assert.ok(checkVerification(broken('--source-ref refs/heads/batch/<name>', '--source-ref refs/tags/<version>'), args).length > 0);
});

test('a broken copy: no "never" wording, or a value given to an opt-out', () => {
  assert.ok(checkForbidden(broken('**Never set `DATABASE_ALLOW_PLAINTEXT`', '**Set `DATABASE_ALLOW_PLAINTEXT`')).length > 0);
  assert.ok(checkForbidden(`${RUNBOOK}\nSet UPLOAD_STORAGE_ALLOW_MEMORY=true for now.\n`).includes('given a value: UPLOAD_STORAGE_ALLOW_MEMORY'));
});

test('a broken copy: another command, other lines, a missing failure class', () => {
  assert.ok(checkConnection(broken(`\n${CHECK_COMMAND}\n`, '\nnode dist/db/migrate.js\n')).includes('the command is not on a line of its own'));
  assert.ok(checkConnection(broken('connected\n0 applied', 'connected\n0 migrations applied')).length > 0);
  assert.ok(checkConnection(broken('| `host_not_found` |', '| host not found |')).includes('failure class missing: host_not_found'));
});

test('a broken copy: two steps swapped, or a step with another who', () => {
  const lines = section(RUNBOOK, '## The steps, in Release order').filter((line) => line.startsWith('| Pre-launch'));
  assert.ok(checkSteps(broken(`${lines[0]}\n${lines[1]}`, `${lines[1]}\n${lines[0]}`)).length > 0);
  assert.ok(checkSteps(broken('| Pre-launch Checklist (item 3), before the Northflank row | Release Engineer |', '| Pre-launch Checklist (item 3), before the Northflank row | The owner |')).length > 0);
});

test('a broken copy: another smoke label, an unrelated origin, a tag for the image', () => {
  assert.ok(checkSmokeUserAndImage(broken(`'{"label":"smoke"}'`, `'{"label":"smoke-user"}'`)).length > 0);
  assert.ok(checkSmokeUserAndImage(broken('same origin as the Environment secret', 'origin of the service, unlike')).length > 0);
  assert.ok(checkSmokeUserAndImage(broken(`\n${IMAGE}\n`, '\nghcr.io/<lower-case owner>/media-mcp:<version>\n')).length > 0);
});

// The runbook with `from` replaced by `to`, where each space in `from` matches any run of whitespace, so a
// phrase the runbook wraps across lines is still found.
const brokenLoose = (from, to) => {
  const pattern = new RegExp(from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+'), 'g');
  assert.match(RUNBOOK, pattern, `the runbook holds ${from}`);
  return RUNBOOK.replace(pattern, to);
};

test('a broken copy (TASK-65.1 Q8): 7 days, merging main, no ls-remote line, the 30-day paragraph under another heading', () => {
  assert.ok(checkRetention(brokenLoose('at least 30 days', 'at least 7 days')).length > 0, 'at least 7 days');
  assert.ok(checkRetention(brokenLoose('never by merging `main` alone', 'by merging `main`')).length > 0, 'by merging main');

  const lines = RUNBOOK.split('\n');
  const lsRemote = lines.findIndex((line) => line.trim() === RETENTION_LINE);
  assert.ok(lsRemote >= 0, `the runbook holds ${RETENTION_LINE} on a line of its own`);
  const withoutLsRemote = [...lines.slice(0, lsRemote), ...lines.slice(lsRemote + 1)].join('\n');
  assert.ok(checkRetention(withoutLsRemote).length > 0, 'the ls-remote line removed');

  // The paragraph of "### The service's image" that starts with the 30-day sentence, up to the next blank line,
  // moved to the end of the runbook, under its last heading.
  const start = RUNBOOK.search(/^A `build-<SHA>` image is kept\s+for\s+at\s+least\s+30\s+days/m);
  assert.ok(start >= 0, 'the runbook holds the 30-day paragraph at the start of a line');
  const blank = RUNBOOK.slice(start).search(/\r?\n[ \t]*\r?\n/);
  const end = blank < 0 ? RUNBOOK.length : start + blank;
  const paragraph = RUNBOOK.slice(start, end);
  const moved = `${RUNBOOK.slice(0, start)}${RUNBOOK.slice(end)}\n\n${paragraph}\n`;
  assert.ok(!section(moved, IMAGE_HEADING).join(' ').includes('at least 30 days'), 'the paragraph left its section');
  assert.ok(checkRetention(moved).length > 0, 'the 30-day paragraph under another heading');
});

test('a broken copy: a real host, a digest, a commit, tokens, a UUID, an address, a certificate', () => {
  const add = (snippet) => checkNoIdentifier(`${RUNBOOK}\n${snippet}\n`);
  assert.ok(add('https://p01--media-mcp--abcd1234.code.run').length > 0);
  assert.ok(add('The host is media-mcp.example-host.app today.').length > 0);
  assert.ok(add(`sha256:${'ab12'.repeat(16)}`).length > 0);
  assert.ok(add(`expected_commit ${'0123456789abcdef'.repeat(2)}01234567`).length > 0);
  assert.ok(add('mmcp_AbCdEf0123456789').length > 0);
  assert.ok(add('ghp_AbCdEf0123456789xyz').length > 0);
  assert.ok(add('Q2xhdWRlU2VjcmV0VmFsdWUxMjM0NTY3OA==').length > 0);
  assert.ok(add('123e4567-e89b-42d3-a456-426614174000').length > 0);
  assert.ok(add('10.0.12.7').length > 0);
  assert.ok(add('someone@example.org').length > 0);
  assert.ok(add('-----BEGIN CERTIFICATE-----').length > 0);
});
