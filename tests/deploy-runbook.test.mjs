import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parse } from 'yaml';
import { verifyAttestation } from '../scripts/northflank-deploy.mjs';
import { read, section, sectionText } from './support/docs.mjs';

// Tests for TASK-25.8: docs/DEPLOY.md, the setup runbook (spec 4.2). It copies names that release.yml and the
// deploy script own, so each check below reads them from there, never from a list of its own. Each check is a
// function of the runbook's text that returns its problems; the clean runbook has none, and each check is also
// shown failing on a broken copy of the runbook's text.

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

const CONNECTION_HEADING = '### Connection check';
// TASK-65.3 K11 (a): who runs the check, with what, and what is recorded.
const CONNECTION_PHRASES = [
  '**Who:** the Release Engineer',
  'per-run override that changes no setting of the job',
  "the Release Candidate's verified `build-<SHA>` digest",
  'after the owner has linked `MIGRATION_DATABASE_URL`',
  'never the token',
];
const MIGRATION_RIGHTS_CELL =
  "`MIGRATION_DATABASE_URL` is missing on the job, or is not the admin string, or `DATABASE_URL`'s user does not exist";

function checkConnection(text) {
  const problems = [];
  const lines = section(text, CONNECTION_HEADING);
  const body = lines.join('\n');
  if (!lines.some((line) => line.trim() === CHECK_COMMAND)) problems.push('the command is not on a line of its own');
  if (!body.includes('`media-mcp-migrate`')) problems.push('the job is not named');
  if (!body.includes('`SUCCESS`')) problems.push('SUCCESS is not named');
  if (!/```text\nconnected\n0 applied\nmigration rights: ok\n```/.test(body)) {
    problems.push('the three expected lines are not a block of their own');
  }
  if (!body.includes('`connection check failed: <class>`')) problems.push('the failure line is not named');
  const flat = sectionText(text, CONNECTION_HEADING);
  for (const phrase of CONNECTION_PHRASES) {
    if (!flat.includes(phrase)) problems.push(`missing from ${CONNECTION_HEADING}: ${phrase}`);
  }
  if (flat.includes('**Who:** the owner')) problems.push(`${CONNECTION_HEADING} still says **Who:** the owner`);
  const table = tableRows(lines);
  const rows = new Set(table.map((row) => codeName(row[0])));
  for (const name of connectionClasses()) {
    if (!rows.has(name)) problems.push(`failure class missing: ${name}`);
  }
  const cell = (name) => table.find((row) => codeName(row[0]) === name)?.[1] ?? '';
  if (cell('migration_rights') !== MIGRATION_RIGHTS_CELL) problems.push('the migration_rights row does not say what it means');
  for (const [name, phrases] of [
    ['config_invalid', ['`DATABASE_URL`', '`MIGRATION_DATABASE_URL`', 'cannot be read with certainty']],
    ['authentication_failed', ['`DATABASE_URL`', '`MIGRATION_DATABASE_URL`']],
  ]) {
    for (const phrase of phrases) {
      if (!cell(name).includes(phrase)) problems.push(`the ${name} row does not name ${phrase}`);
    }
  }
  return problems;
}

// --- The order of the steps, the smoke user and the image ---

// The v1-shared-service spec's runbook rows, with the one delta of v1-video-submissions spec 4.5 (TASK-65.3 K11 (b)):
// the Release Engineer runs the connection check.
const isConnectionCheckRow = (row) => (row[2] ?? '').startsWith('**Connection check');

function specSteps() {
  const rows = tableRows(section(SPEC, '#### The setup runbook, `docs/DEPLOY.md`'));
  assert.equal(rows.filter(isConnectionCheckRow).length, 1, "the spec's table has one connection check row");
  return rows.map((row) => [row[0], isConnectionCheckRow(row) ? 'Release Engineer' : row[1]]);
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

// --- The mark of the 30-day rule (Edge-case Search, TASK-65, R4) ---

// The phrase the script's header comment holds once it has the 30-day rule. The header before the rule held
// "beyond the newest five" alone, so a mark without the age would let a branch with the old prune pass.
const RULE_PHRASE = 'beyond the newest five and older than 30 days';
const RULE_MARK = /its header comment says it deletes the versions "([^"]*)"/;
const PRUNE_SCRIPT = read('scripts', 'prune-build-images.mjs');

// The script's header comment: its `//` lines from line 1, joined with one space, whitespace collapsed.
function headerComment(scriptText) {
  const lines = scriptText.split(/\r?\n/);
  const end = lines.findIndex((line) => !line.trimStart().startsWith('//'));
  const header = lines.slice(0, end < 0 ? lines.length : end);
  return header.map((line) => line.trimStart().slice(2)).join(' ').replace(/\s+/g, ' ').trim();
}

// The open-branch check's quoted mark is the script header's phrase, with the age; and every statement of the
// rule in the runbook names the age.
function checkRuleMark(text, scriptText = PRUNE_SCRIPT) {
  const problems = [];
  const mark = RULE_MARK.exec(sectionText(text, VERIFY_HEADING))?.[1];
  if (mark === undefined) problems.push(`no quoted mark of the rule in ${VERIFY_HEADING}`);
  else {
    if (mark !== RULE_PHRASE) problems.push(`the quoted mark is not "${RULE_PHRASE}": "${mark}"`);
    if (!headerComment(scriptText).includes(mark)) problems.push(`the quoted mark is not in the script's header: "${mark}"`);
  }
  const flat = text.replace(/\s+/g, ' ');
  for (const match of flat.matchAll(/beyond the newest five(?! and older than 30 days)/gi)) {
    problems.push(`the rule stated without its age at offset ${match.index}`);
  }
  return problems;
}

// --- The migration user's connection string, on the job alone (TASK-65.3 K11 (c)) ---

const DATABASE_HEADING = '### Database and secrets, on both the service and the job';
const MIGRATION_ADMIN_PHRASES = [
  'create a new secret group, `media-mcp-migrate-admin`',
  'Tick only the connection string whose name ends in `_ADMIN`',
  'give it the alias `MIGRATION_DATABASE_URL`',
  'apply the group to the job `media-mcp-migrate` only',
  'Never to the service `media-mcp`',
  'the four facts that must hold are: a separate group, only the `_ADMIN` connection string, the alias `MIGRATION_DATABASE_URL`, the job alone',
  "no value, no name of the string's user",
];

function checkMigrationAdmin(text) {
  const flat = sectionText(text, DATABASE_HEADING);
  return MIGRATION_ADMIN_PHRASES.filter((phrase) => !flat.includes(phrase)).map(
    (phrase) => `missing from ${DATABASE_HEADING}: ${phrase}`,
  );
}

// --- The smoke user's key, the phone check's video steps, and a link on another origin ---

const USERS_HEADING = '### The users, the smoke token, the phone check and the spend';
const SMOKE_KEY_SENTENCE = 'The smoke user needs no real OpenRouter key: smoke check 13 stores a fake-format one.';
const OLD_SMOKE_KEY_SENTENCE = 'The smoke user needs no OpenRouter key';
// In the order the owner does them. The upload is the step before the three video steps.
const PHONE_CHECK_PHRASES = [
  '`inspect_upload` sees it',
  'store a fake-format key (`sk-or-v1-` and 16 letters or digits, never a real key)',
  "on the owner's own user through the settings link",
  'call `generate_video` with a short prompt, a duration and a resolution from `list_video_models`, and see it accepted',
  'call it again with the same `request_id`',
  'see the same job returned',
  'The owner tells the Manager which of these passed.',
];
const OTHER_ORIGIN_PHRASES = [
  'fails smoke checks 8, 9, 11 and 15',
  'checks 16 and 17, which depend on 15',
  'check 13 when the smoke user has no stored key',
];

function checkSmokeUserKey(text) {
  const problems = [];
  const users = sectionText(text, USERS_HEADING);
  if (!users.includes(SMOKE_KEY_SENTENCE)) problems.push(`missing: ${SMOKE_KEY_SENTENCE}`);
  if (text.includes(OLD_SMOKE_KEY_SENTENCE)) problems.push(`still there: ${OLD_SMOKE_KEY_SENTENCE}`);
  return problems;
}

// The phone check alone: from its own numbered item to the next one.
function phoneCheck(text) {
  const lines = section(text, USERS_HEADING);
  const start = lines.findIndex((line) => /^\d+\. \*\*The phone check \(L7\),\*\*/.test(line));
  if (start < 0) return '';
  const end = lines.findIndex((line, index) => index > start && /^\d+\. /.test(line));
  return lines.slice(start, end < 0 ? lines.length : end).join(' ').replace(/\s+/g, ' ');
}

function checkPhoneCheck(text) {
  const problems = [];
  const steps = phoneCheck(text);
  let from = 0;
  for (const phrase of PHONE_CHECK_PHRASES) {
    const at = steps.indexOf(phrase, from);
    if (at >= 0) from = at + phrase.length;
    else problems.push(`${steps.includes(phrase) ? 'out of order' : 'missing'} in the phone check: ${phrase}`);
  }
  return problems;
}

function checkOtherOrigin(text) {
  const row = tableRowNamed(text, 'PUBLIC_ORIGIN');
  return OTHER_ORIGIN_PHRASES.filter((phrase) => !row.includes(phrase)).map(
    (phrase) => `missing from the PUBLIC_ORIGIN row: ${phrase}`,
  );
}

// The runbook's table row whose first cell is `name` as code.
const tableRowNamed = (text, name) => text.split(/\r?\n/).find((line) => line.startsWith(`| \`${name}\` |`)) ?? '';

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

test("Edge case (TASK-65, R4): the open-branch check's mark is the script header's phrase with its age, and the runbook never states the rule without the age", () => {
  assert.deepEqual(checkRuleMark(RUNBOOK), []);
});

test('M7 (TASK-65.3): the owner links the admin string to the job alone, in a group of its own', () => {
  assert.deepEqual(checkMigrationAdmin(RUNBOOK), []);
});

test("the smoke user's step says it needs no real OpenRouter key, because smoke check 13 stores a fake-format one", () => {
  assert.deepEqual(checkSmokeUserKey(RUNBOOK), []);
});

test('the phone check stores a fake-format key after the upload, has a video accepted, then has the same job returned', () => {
  assert.deepEqual(checkPhoneCheck(RUNBOOK), []);
});

test('the PUBLIC_ORIGIN row names every smoke check a link on another origin fails', () => {
  assert.deepEqual(checkOtherOrigin(RUNBOOK), []);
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

// The runbook with the classes table's row for `name` replaced by `line`, which must differ from the runbook's own.
const withClassRow = (name, line) => {
  const lines = RUNBOOK.split('\n');
  const start = lines.findIndex((text) => text.trim() === CONNECTION_HEADING);
  const index = lines.findIndex((text, at) => start >= 0 && at > start && text.startsWith(`| \`${name}\` |`));
  assert.ok(index >= 0, `the runbook has a ${name} row under ${CONNECTION_HEADING}`);
  assert.notEqual(lines[index], line, `the runbook's ${name} row is not the broken one`);
  lines[index] = line;
  return lines.join('\n');
};

test('a broken copy (TASK-65.3 K11): two lines, the owner, a manual run, an un-coded or old class row', () => {
  assert.ok(
    checkConnection(broken('0 applied\nmigration rights: ok\n', '0 applied\n')).includes('the three expected lines are not a block of their own'),
    'the third line removed',
  );
  assert.ok(
    checkConnection(broken('**Who:** the Release Engineer', '**Who:** the owner')).some((p) => p.includes('**Who:**')),
    'Who: the owner',
  );
  assert.ok(
    checkConnection(broken('per-run override', 'manual run')).some((p) => p.includes('per-run override')),
    'a manual run',
  );
  assert.ok(
    checkConnection(broken('| `migration_rights` |', '| migration rights |')).includes('failure class missing: migration_rights'),
    'the migration_rights row un-coded',
  );
  const oldConfigRow =
    '| `config_invalid` | `DATABASE_URL` is missing on the job or not a valid connection string, or `DATABASE_CA_CERT` is not PEM |';
  assert.ok(
    checkConnection(withClassRow('config_invalid', oldConfigRow)).some((p) => p.includes('config_invalid') && p.includes('MIGRATION_DATABASE_URL')),
    "today's config_invalid row",
  );
  const oldAuthenticationRow =
    "| `authentication_failed` | The user or the password in `DATABASE_URL` was refused: link the addon's string again |";
  assert.ok(
    checkConnection(withClassRow('authentication_failed', oldAuthenticationRow)).some(
      (p) => p.includes('authentication_failed') && p.includes('MIGRATION_DATABASE_URL'),
    ),
    "today's authentication_failed row",
  );
});

test('a broken copy (TASK-65.3 K11): the connection check with the owner as who', () => {
  assert.ok(
    checkSteps(broken('| Release Engineer | [Connection check](#connection-check) |', '| The owner | [Connection check](#connection-check) |')).length > 0,
  );
});

test('a broken copy (TASK-65.3 K11): a reused group, another string, another alias, the service as well', () => {
  const missing = (copy, phrase) => checkMigrationAdmin(copy).some((p) => p.includes(phrase));
  assert.ok(missing(brokenLoose('create a new secret group', 'reuse the secret group'), 'create a new secret group'), 'a reused group');
  assert.ok(missing(brokenLoose('ends in `_ADMIN`', 'ends in `_URI`'), 'ends in `_ADMIN`'), 'the _URI string');
  assert.ok(
    missing(brokenLoose('the alias `MIGRATION_DATABASE_URL`', 'the alias `DATABASE_URL`'), 'give it the alias `MIGRATION_DATABASE_URL`'),
    'another alias',
  );
  assert.ok(
    missing(
      brokenLoose('to the job `media-mcp-migrate` only', 'to the job `media-mcp-migrate` and the service `media-mcp`'),
      'apply the group to the job `media-mcp-migrate` only',
    ),
    'the service as well',
  );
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

test('a broken copy (Edge case, R4): the mark without its age, the rule stated without its age, a header without the phrase', () => {
  const quoted = `its header comment says it deletes the versions "${RULE_PHRASE}"`;
  const noAgeMark = brokenLoose(quoted, 'its header comment says it deletes the versions "beyond the newest five"');
  assert.ok(checkRuleMark(noAgeMark).some((p) => p.startsWith('the quoted mark is not')), 'the mark without its age');
  const noMark = brokenLoose(quoted, 'its header comment holds the rule');
  assert.ok(checkRuleMark(noMark).some((p) => p.startsWith('no quoted mark')), 'no mark');
  const noAge = brokenLoose('versions beyond the newest five and older than 30 days.', 'versions beyond the newest five.');
  assert.ok(checkRuleMark(noAge).some((p) => p.startsWith('the rule stated without its age')), 'the rule without its age');
  // The script's header as it was before the 30-day rule: the mark is not in it.
  const oldHeader = PRUNE_SCRIPT.replace(RULE_PHRASE, 'beyond the newest five');
  assert.notEqual(oldHeader, PRUNE_SCRIPT);
  assert.ok(checkRuleMark(RUNBOOK, oldHeader).some((p) => p.includes("not in the script's header")), 'an old header');
});

test('a broken copy: the old smoke-user sentence, a real key on the phone, the video before the key, the old origin row', () => {
  assert.equal(checkSmokeUserKey(broken(SMOKE_KEY_SENTENCE, `${OLD_SMOKE_KEY_SENTENCE}.`)).length, 2, 'the old sentence');
  assert.ok(checkPhoneCheck(broken(', never a real key)', ')')).some((p) => p.startsWith('missing')), 'no "never a real key"');
  const lines = RUNBOOK.split('\n');
  const key = lines.findIndex((line) => line.includes('store a fake-format key'));
  const swapped = [...lines.slice(0, key), lines[key + 1], lines[key], ...lines.slice(key + 2)].join('\n');
  assert.ok(checkPhoneCheck(swapped).some((p) => p.startsWith('out of order')), 'the video before the key');
  assert.ok(checkOtherOrigin(broken('8, 9, 11 and 15', '8, 9 and 11')).length > 0, 'the old checks');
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
