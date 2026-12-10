// The Proof Walk of Repair Milestone 2 of the second Pit Stop (TASK-51, "checks on the
// repository"). It uses the real feature once for each acceptance criterion of TASK-51.1 to
// TASK-51.4, and prints what it did and what it saw, one section per criterion. Run it from the
// repository root:
//
//   node docs/specs/v1-shared-service/proof-walk-milestone-repair-2-2/walk.mjs > docs/specs/v1-shared-service/proof-walk-milestone-repair-2-2/output.txt
//
// It exits 0 only when every proof is green. It uses Node built-ins, git, and `yaml` from the root
// node_modules. Its data is synthetic: scratch Git repositories in a temporary folder, with made-up
// Markdown, branches, commits and tags; it removes them when it ends. It prints no local path.
//
// The link check (scripts/check-links.mjs) and the guard (scripts/guard-main.mjs) run as the real
// commands, as child processes. The two workflows cannot run here (no GitHub Actions): they are read
// as YAML, and the guard workflow's job is played locally step by step, as Actions runs it for each
// pull request event its `on` lists (Manager decision 65: pull_request_target): a shallow checkout
// without tags of the commit actions/checkout takes for that event (the base branch, when the step
// sets no `ref`), then the step's own `run` line with the step's own `env`, its `${{ }}`
// expressions filled from a synthetic pull request event. A head branch that edits the guard to
// always allow shows which copy of the guard runs.
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const ROOT = fileURLToPath(new URL('../../../../', import.meta.url));
const LINKS = join(ROOT, 'scripts', 'check-links.mjs');
const GUARD = join(ROOT, 'scripts', 'guard-main.mjs');
const SCRATCH = mkdtempSync(join(tmpdir(), 'proof-walk-r2-'));
const HOME = join(SCRATCH, 'home');
mkdirSync(HOME);

// ------------------------------------------------------------------ output, per section
const sections = [];
const hide = (text) =>
  String(text)
    .replaceAll(SCRATCH, '<scratch>')
    .replaceAll(SCRATCH.replaceAll('\\', '/'), '<scratch>')
    .replaceAll(ROOT, '<root>/')
    .replaceAll(ROOT.replace(/[\\/]$/, ''), '<root>');
function section(id, title) {
  const s = { id, lines: [`\n== ${id}: ${title}`], failures: [] };
  s.did = (text) => s.lines.push(`  did:  ${hide(text)}`);
  s.saw = (text) => s.lines.push(`  saw:  ${hide(text)}`);
  s.note = (text) => s.lines.push(`  note: ${hide(text)}`);
  s.expect = (ok, text) => {
    s.lines.push(`  ${ok ? 'ok  ' : 'FAIL'}  ${hide(text)}`);
    if (!ok) s.failures.push(text);
    return ok;
  };
  sections.push(s);
  return s;
}
const shown = (text) => JSON.stringify(text.replace(/\n$/, ''));

// ------------------------------------------------------------------ helpers
// Fixed names and dates, so the synthetic commits are the same on every run.
const GIT_ENV = {
  ...process.env,
  HOME,
  GIT_CONFIG_NOSYSTEM: '1',
  GIT_AUTHOR_NAME: 'Proof Walk',
  GIT_AUTHOR_EMAIL: 'walk@example.invalid',
  GIT_COMMITTER_NAME: 'Proof Walk',
  GIT_COMMITTER_EMAIL: 'walk@example.invalid',
  GIT_AUTHOR_DATE: '2026-01-01T00:00:00Z',
  GIT_COMMITTER_DATE: '2026-01-01T00:00:00Z',
};
const GIT_FLAGS = ['-c', 'init.defaultBranch=main', '-c', 'commit.gpgsign=false', '-c', 'tag.gpgsign=false', '-c', 'core.autocrlf=false'];
function git(cwd, ...args) {
  const r = spawnSync('git', ['-C', cwd, ...GIT_FLAGS, ...args], { encoding: 'utf8', env: GIT_ENV });
  if (r.status !== 0) throw new Error(`git ${args.join(' ')}: ${r.stderr.trim()}`);
  return r.stdout.trim();
}
function writeFiles(dir, files) {
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), text);
  }
}
// A scratch Git repository: `tracked` files are added to the index, `untracked` ones only written.
function repo(name, tracked, untracked = {}) {
  const dir = join(SCRATCH, name);
  mkdirSync(dir, { recursive: true });
  git(dir, 'init', '-q');
  writeFiles(dir, tracked);
  git(dir, 'add', '--', ...Object.keys(tracked));
  writeFiles(dir, untracked);
  return dir;
}
function node(args, { cwd = ROOT, env } = {}) {
  const r = spawnSync(process.execPath, args, { cwd, encoding: 'utf8', env: env ?? { PATH: process.env.PATH, HOME } });
  return { code: r.status, stdout: r.stdout, stderr: r.stderr };
}
const md = (...rows) => `${rows.join('\n')}\n`;

// ------------------------------------------------------------------ TASK-51.1: the link check
function walkLinks() {
  {
    const s = section('51.1 #1', 'exit 0 when every relative link resolves to a file and, for .md, to a GitHub heading anchor (duplicates -1, -2)');
    const dir = repo('links-good', {
      'README.md': md(
        '# Guide',
        'See [the notes](docs/b.md#notes-and-more), [the second setup](#setup-1), [the third](#setup-2),',
        '[the docs folder](docs/), [a picture](docs/pic.png) and [the code](src/app.ts).',
        '## Setup',
        '## Setup',
        '## Setup',
      ),
      'docs/b.md': md('## Notes and more', 'Back to [the guide](../README.md#guide) or [the top](/README.md).'),
      'docs/pic.png': 'not really a picture\n',
      'src/app.ts': 'export {};\n',
    });
    s.did('made a scratch repository: README.md with three "## Setup" headings and links to a heading in docs/b.md, to #setup-1 and #setup-2, to a folder, a picture and a .ts file; docs/b.md links back by a relative and a root path');
    s.did('ran the real command `node scripts/check-links.mjs <repository>`');
    const r = node([LINKS, dir]);
    s.saw(`exit ${r.code}, stdout ${shown(r.stdout)}, stderr ${shown(r.stderr)}`);
    s.expect(r.code === 0, 'exit 0');
    s.expect(r.stdout === 'check-links: 2 files, 8 links, all resolve\n', 'one summary line: 2 files, 8 links, all resolve');
  }
  {
    const s = section('51.1 #2', 'exit 1, each broken link as <file>:<line>: <target> with whether the file or the anchor is missing');
    const dir = repo('links-broken', {
      'README.md': md('# Guide', '', 'A [missing file](gone.md).', 'A [missing heading](docs/b.md#no-such-heading).', 'A [missing own heading](#nowhere) and [a good one](#guide).'),
      'docs/b.md': md('## Notes', 'Up to [a folder that is not there](../nothere/).'),
    });
    s.did('made a scratch repository with a link to a missing file, to a missing heading in another file, to a missing heading in its own file, and to a missing folder, beside one good link');
    s.did('ran `node scripts/check-links.mjs <repository>`');
    const r = node([LINKS, dir]);
    s.saw(`exit ${r.code}, stdout:`);
    for (const line of r.stdout.trimEnd().split('\n')) s.saw(`  ${line}`);
    s.expect(r.code === 1, 'exit 1');
    s.expect(
      r.stdout ===
        md(
          'README.md:3: gone.md (missing file)',
          'README.md:4: docs/b.md#no-such-heading (missing anchor)',
          'README.md:5: #nowhere (missing anchor)',
          'docs/b.md:2: ../nothere/ (missing file)',
          'check-links: 4 broken links of 5 in 2 files',
        ),
      'one line per broken link, in file then line order, each saying (missing file) or (missing anchor), then the summary',
    );
  }
  {
    const s = section('51.1 #3', 'links with a scheme, links in fenced code and inline code are ignored; percent-encoded paths are decoded');
    const dir = repo('links-skipped', {
      'README.md': md(
        '# Guide',
        'Web [site](https://example.invalid/nope.md), [mail](mailto:nobody@example.invalid), [ftp](ftp://example.invalid/x).',
        '```md',
        '[in a fence](fenced-nope.md)',
        '```',
        '~~~~',
        '[in a tilde fence](tilde-nope.md)',
        '~~~~',
        'Inline `[in code](code-nope.md)` and ``[in double code](code2-nope.md)``.',
        'Spaces: [notes](my%20notes.md#caf%C3%A9-menu).',
      ),
      'my notes.md': md('## Café menu'),
    });
    s.did('made a scratch repository whose README.md has https:, mailto: and ftp: links, links to missing files inside ``` and ~~~~ fences and inside `code` and ``code`` spans, and a link to "my%20notes.md#caf%C3%A9-menu"');
    s.did('ran `node scripts/check-links.mjs <repository>`');
    const r = node([LINKS, dir]);
    s.saw(`exit ${r.code}, stdout ${shown(r.stdout)}`);
    s.expect(r.code === 0, 'exit 0: nothing ignored was reported');
    s.expect(r.stdout === 'check-links: 2 files, 1 links, all resolve\n', 'only the percent-encoded link was checked (1 link), and it resolved to "my notes.md" and its heading "café-menu"');
  }
  {
    const s = section('51.1 #4', 'it checks the Markdown files Git tracks, by default from the repository root');
    const dir = repo(
      'links-tracked',
      { 'a.md': md('[x](gone-a.md)'), 'deep/er/my notes.md': md('[y](gone-b.md)'), 'notes.txt': '[z](gone-c.md)\n' },
      { 'untracked.md': md('[w](gone-d.md)') },
    );
    s.did('made a scratch repository with tracked a.md and "deep/er/my notes.md", a tracked notes.txt and an untracked untracked.md, each with one broken link');
    s.did('ran `node scripts/check-links.mjs <repository>`');
    const r = node([LINKS, dir]);
    s.saw(`exit ${r.code}, stdout:`);
    for (const line of r.stdout.trimEnd().split('\n')) s.saw(`  ${line}`);
    s.expect(
      r.code === 1 && r.stdout === md('a.md:1: gone-a.md (missing file)', 'deep/er/my notes.md:1: gone-b.md (missing file)', 'check-links: 2 broken links of 2 in 2 files'),
      'the two tracked .md files are checked, at any depth and with a space in the name; the .txt and the untracked file are not',
    );
    s.did('ran `node <root>/scripts/check-links.mjs` with no argument, from inside the scratch repository');
    const d = node([LINKS], { cwd: dir });
    const tracked = git(ROOT, 'ls-files', '--', '*.md').split('\n').filter((p) => p !== '').length;
    s.saw(`exit ${d.code}, stdout ${shown(d.stdout)}; \`git ls-files -- '*.md'\` in this repository lists ${tracked} files`);
    s.expect(d.code === 0 && d.stdout.startsWith(`check-links: ${tracked} files,`), 'with no argument it checks the repository above its scripts folder, not the current directory');
  }
  {
    const s = section('51.1 #5', 'run on this repository it exits 0');
    s.did('ran `node scripts/check-links.mjs` at the root of this repository');
    const r = node([LINKS]);
    s.saw(`exit ${r.code}, stdout ${shown(r.stdout)}`);
    for (const line of r.stdout.trimEnd().split('\n').slice(0, 10)) if (!line.startsWith('check-links:')) s.saw(`  ${line}`);
    s.expect(r.code === 0 && /^check-links: \d+ files, \d+ links, all resolve\n$/.test(r.stdout), 'exit 0, every link resolves');
  }
}

// ------------------------------------------------------------------ TASK-51.2: docs.yml
const PIN = /uses:\s*[\w.-]+\/[\w.-]+@[0-9a-f]{40}\s+#\s*v\d/;
function houseRules(s, file, text, wf) {
  const uses = text.split('\n').filter((l) => /^\s*-?\s*uses:/.test(l));
  s.saw(`${file}: uses lines: ${uses.map((l) => l.trim().replace(/^- /, '')).join(' | ')}`);
  s.expect(uses.length > 0 && uses.every((l) => PIN.test(l)), 'every action is pinned by a full 40-hex commit SHA with a # v<version> comment');
  s.saw(`${file}: permissions ${JSON.stringify(wf.permissions)}; job permissions ${JSON.stringify(Object.values(wf.jobs).map((j) => j.permissions ?? null))}`);
  s.expect(JSON.stringify(wf.permissions) === '{"contents":"read"}' && Object.values(wf.jobs).every((j) => j.permissions === undefined), 'permissions contents: read, and no job widens them');
  const checkouts = Object.values(wf.jobs).flatMap((j) => j.steps.filter((st) => String(st.uses ?? '').startsWith('actions/checkout@')));
  s.saw(`${file}: checkout with ${JSON.stringify(checkouts.map((c) => c.with ?? null))}`);
  s.expect(checkouts.length > 0 && checkouts.every((c) => c.with?.['persist-credentials'] === false), 'every checkout sets persist-credentials: false');
  s.saw(`${file}: timeout-minutes ${JSON.stringify(Object.values(wf.jobs).map((j) => j['timeout-minutes']))}`);
  s.expect(Object.values(wf.jobs).every((j) => Number.isInteger(j['timeout-minutes']) && j['timeout-minutes'] > 0 && j['timeout-minutes'] <= 10), 'every job has a timeout of 1 to 10 minutes');
  s.expect(!text.includes('${{ secrets.'), 'the file reads no secret');
  s.note('the repository\'s own workflow tests (tests/check-workflows.test.mjs, tests/workflows-no-openrouter.test.mjs) check the same rules over every workflow, in `npm test`');
}

function walkDocsWorkflow() {
  const file = '.github/workflows/docs.yml';
  const text = readFileSync(join(ROOT, file), 'utf8');
  const wf = parse(text);
  {
    const s = section('51.2 #1', 'docs.yml runs on pull_request and on push to main for Markdown, the link check, its test and itself, and runs both on Node 26');
    s.did(`read ${file} as YAML`);
    const on = wf.on ?? {};
    s.saw(`triggers: ${JSON.stringify(on)}`);
    const want = ['**/*.md', 'scripts/check-links.mjs', 'tests/check-links.test.mjs', '.github/workflows/docs.yml'];
    const covers = (paths) => Array.isArray(paths) && want.every((p) => paths.includes(p));
    s.expect(Object.keys(on).sort().join() === 'pull_request,push', 'it runs on pull_request and on push, and nothing else');
    s.expect(JSON.stringify(on.push?.branches) === '["main"]', 'push is limited to main');
    s.expect(covers(on.pull_request?.paths) && covers(on.push?.paths), `both paths lists cover ${want.join(', ')}`);
    const jobs = Object.entries(wf.jobs ?? {});
    for (const [id, job] of jobs) {
      s.saw(`job ${id}, name ${JSON.stringify(job.name)}, steps: ${job.steps.map((st) => st.run ?? `${st.uses.split('@')[0]} ${JSON.stringify(st.with ?? {})}`).join(' | ')}`);
    }
    const job = jobs[0]?.[1];
    const runs = job?.steps.map((st) => st.run).filter(Boolean) ?? [];
    const nodeVersion = job?.steps.find((st) => String(st.uses ?? '').startsWith('actions/setup-node@'))?.with?.['node-version'];
    s.expect(jobs.length === 1, 'one job');
    s.expect(runs.join(' | ') === 'node scripts/check-links.mjs | node --test tests/check-links.test.mjs', 'it runs `node scripts/check-links.mjs` and `node --test tests/check-links.test.mjs`');
    s.expect(String(nodeVersion) === '26', 'on Node 26');
    s.note('a workflow cannot run here (no GitHub Actions); its commands are the ones walked in 51.1 #5 and run by `npm test`');
  }
  {
    const s = section('51.2 #2', "docs.yml follows the repository's workflow rules");
    s.did(`read ${file} as text and as YAML`);
    houseRules(s, file, text, wf);
  }
}

// ------------------------------------------------------------------ TASK-51.3: the guard
// A working repository and a bare one it pushes to. Every commit holds a copy of the real guard
// script, as a checkout of the repository would.
function guardRepos() {
  const bare = join(SCRATCH, 'remote.git');
  const work = join(SCRATCH, 'work');
  git(SCRATCH, 'init', '-q', '--bare', bare);
  mkdirSync(work);
  git(work, 'init', '-q');
  writeFiles(work, { 'scripts/guard-main.mjs': readFileSync(GUARD, 'utf8'), 'README.md': '# Synthetic\n' });
  git(work, 'add', '-A');
  git(work, 'commit', '-q', '-m', 'main');
  git(work, 'remote', 'add', 'origin', bare);
  const branch = (name, message) => {
    git(work, 'checkout', '-q', '-b', name, 'main');
    git(work, 'commit', '-q', '--allow-empty', '-m', `${message} (parent)`);
    const parent = git(work, 'rev-parse', 'HEAD');
    git(work, 'commit', '-q', '--allow-empty', '-m', message);
    return { parent, head: git(work, 'rev-parse', 'HEAD') };
  };
  const b = {
    light: branch('batch/light', 'a Release approved, lightweight tag'),
    annotated: branch('batch/annotated', 'a Release approved, annotated tag'),
    untagged: branch('batch/untagged', 'a batch with no tag'),
    parent: branch('batch/parent-tagged', 'a version tag on the parent only'),
    other: branch('batch/other-tag', 'only a non-version tag'),
    feature: branch('feature/docs', 'an ordinary pull request'),
  };
  git(work, 'tag', 'v1.4.0', b.light.head);
  git(work, 'tag', '-a', '-m', 'v1.5.0', 'v1.5.0', b.annotated.head);
  git(work, 'tag', 'v1.3.0', b.parent.parent);
  git(work, 'tag', '-a', '-m', 'r', 'release-1', b.other.head);
  git(work, 'tag', 'v1.2.3-rc1', b.other.head);
  git(work, 'branch', 'v9.9.9', b.untagged.head);
  git(work, 'push', '-q', '--tags', 'origin', 'main', 'batch/light', 'batch/annotated', 'batch/untagged', 'batch/parent-tagged', 'batch/other-tag', 'feature/docs', 'v9.9.9');
  return { bare, work, b };
}

const prEnv = (inputs) => ({ PATH: process.env.PATH, HOME, ...inputs });
const short = (sha) => sha.slice(0, 7);
function guardCase(s, label, inputs, remote, expectCode, expectText) {
  const r = node([GUARD, remote], { env: prEnv(inputs) });
  const out = (r.code === 0 ? r.stdout : r.stderr).trimEnd();
  s.saw(`${label} -> exit ${r.code}, ${r.code === 0 ? 'stdout' : 'stderr'}:`);
  for (const line of out.split('\n')) s.saw(`  ${line}`);
  const where = r.code === 0 ? r.stderr : r.stdout;
  s.expect(r.code === expectCode && expectText.every((t) => out.includes(t)) && where === '', `${label}: exit ${expectCode}${expectText.length ? `, saying ${expectText.map((t) => JSON.stringify(t)).join(' and ')}` : ''}`);
  return r;
}

function walkGuard(g) {
  const { bare, b } = g;
  const pr = (head, sha, base = 'main') => ({ GITHUB_BASE_REF: base, GITHUB_HEAD_REF: head, PR_HEAD_SHA: sha });
  const intro = (s) => {
    s.did('a synthetic working repository pushed to a bare one (the remote): branch batch/light has lightweight tag v1.4.0 on its head commit, batch/annotated annotated tag v1.5.0; batch/untagged none (a branch named v9.9.9 points at it); batch/parent-tagged has v1.3.0 on the parent of its head only; batch/other-tag has release-1 and v1.2.3-rc1 on its head; feature/docs is an ordinary branch');
    s.did('ran the real command `node scripts/guard-main.mjs <remote>` with only PATH, HOME and the pull request\'s inputs in its environment');
  };
  {
    const s = section('51.3 #1', 'base main, head batch/<name>, a version tag on the head commit: exit 0');
    intro(s);
    guardCase(s, `batch/light, head ${short(b.light.head)}`, pr('batch/light', b.light.head), bare, 0, ['batch/light carries version tag v1.4.0 on its head commit; allowed']);
    guardCase(s, `batch/annotated, head ${short(b.annotated.head)}`, pr('batch/annotated', b.annotated.head), bare, 0, ['batch/annotated carries version tag v1.5.0 on its head commit; allowed']);
  }
  {
    const s = section('51.3 #2', 'base main, head batch/<name>, no version tag on the head commit: exit 1, naming the branch and the missing version tag');
    intro(s);
    for (const [name, key] of [['batch/untagged', 'untagged'], ['batch/parent-tagged', 'parent'], ['batch/other-tag', 'other']]) {
      guardCase(s, `${name}, head ${short(b[key].head)}`, pr(name, b[key].head), bare, 1, [`refused: ${name}: the Release's version tag is missing on its head commit ${b[key].head}.`, 'Version Tagging']);
    }
    s.did('pushed a new commit on batch/light after its tag, so its version tag is on the old head; PR_HEAD_SHA is the new head');
    git(g.work, 'checkout', '-q', 'batch/light');
    git(g.work, 'commit', '-q', '--allow-empty', '-m', 'a change after the tag');
    const moved = git(g.work, 'rev-parse', 'HEAD');
    git(g.work, 'push', '-q', 'origin', 'batch/light');
    guardCase(s, `batch/light, new head ${short(moved)}`, pr('batch/light', moved), bare, 1, ["refused: batch/light: the Release's version tag is missing"]);
  }
  {
    const s = section('51.3 #3', 'any other head branch, or any base but main: exit 0');
    intro(s);
    guardCase(s, 'base main, head feature/docs', pr('feature/docs', b.feature.head), bare, 0, ['does not apply (base main, head feature/docs); allowed']);
    guardCase(s, 'base batch/v1-shared-service, head batch/untagged (a Milestone into a Batch Branch)', pr('batch/untagged', b.untagged.head, 'batch/v1-shared-service'), bare, 0, ['does not apply (base batch/v1-shared-service, head batch/untagged); allowed']);
    guardCase(s, 'base develop, head batch/untagged', pr('batch/untagged', b.untagged.head, 'develop'), bare, 0, ['does not apply']);
    guardCase(s, 'base main, head Batch/untagged (case differs)', pr('Batch/untagged', b.untagged.head), bare, 0, ['does not apply']);
    const none = join(SCRATCH, 'no-such-remote');
    guardCase(s, 'base main, head feature/docs, an unreadable remote', pr('feature/docs', b.feature.head), none, 0, ['does not apply']);
    s.note('the last case shows the remote is not read when the guard does not apply');
  }
  {
    const s = section('51.3 #4', "inputs from the pull request's environment; a missing input, or tags that cannot be read, refuse with exit 1");
    intro(s);
    const full = pr('batch/light', b.light.head);
    for (const name of ['GITHUB_BASE_REF', 'GITHUB_HEAD_REF', 'PR_HEAD_SHA']) {
      const env = { ...full };
      delete env[name];
      guardCase(s, `${name} absent`, env, bare, 1, [`refused: missing ${name} in the pull request's environment`]);
    }
    guardCase(s, 'GITHUB_HEAD_REF empty', { ...full, GITHUB_HEAD_REF: '' }, bare, 1, ['refused: missing GITHUB_HEAD_REF']);
    guardCase(s, 'no input at all', {}, bare, 1, ['refused: missing GITHUB_BASE_REF, GITHUB_HEAD_REF, PR_HEAD_SHA']);
    guardCase(s, 'PR_HEAD_SHA a short SHA', { ...full, PR_HEAD_SHA: short(b.light.head) }, bare, 1, ['refused: PR_HEAD_SHA is not a full commit SHA']);
    guardCase(s, 'GITHUB_SHA set to a tagged commit, PR_HEAD_SHA absent', { GITHUB_BASE_REF: 'main', GITHUB_HEAD_REF: 'batch/untagged', GITHUB_SHA: b.annotated.head }, bare, 1, ['refused: missing PR_HEAD_SHA']);
    const none = join(SCRATCH, 'no-such-remote');
    guardCase(s, 'batch/light, tagged, but the remote cannot be read (a path that is no repository)', full, none, 1, ['refused: could not read the tags of', 'The check could not run; re-run it once the tags can be read.']);
    guardCase(s, 'batch/light, tagged, remote an option-like "--upload-pack=x"', full, '--upload-pack=x', 1, ['usage: node scripts/guard-main.mjs [remote]']);
  }
}

// ------------------------------------------------------------------ TASK-51.4: guard-main.yml
// Fills `${{ a.b.c }}` from the context, as Actions does; an unknown path gives ''.
function fill(text, context) {
  return String(text).replace(/\$\{\{\s*([\w.-]+)\s*\}\}/g, (_, path) => String(path.split('.').reduce((v, k) => v?.[k], context) ?? ''));
}

// The pull request events this walk can play, and the commit actions/checkout takes when its step
// sets no `ref`: on pull_request_target the base branch's last commit, on pull_request the merge of
// the head into the base (played here by the head branch, whose changes the merge holds).
const PR_EVENTS = ['pull_request_target', 'pull_request'];

// A shallow checkout without tags of `ref` (a branch or a commit SHA) from the bare repository.
function shallowCheckout(g, ref, dir) {
  mkdirSync(dir);
  git(dir, 'init', '-q');
  git(dir, 'remote', 'add', 'origin', `file://${g.bare.replaceAll('\\', '/')}`);
  git(dir, '-c', 'protocol.version=2', 'fetch', '-q', '--depth', '1', '--no-tags', 'origin', ref);
  git(dir, 'checkout', '-q', 'FETCH_HEAD');
}

function walkGuardWorkflow(g) {
  const file = '.github/workflows/guard-main.yml';
  const text = readFileSync(join(ROOT, file), 'utf8');
  const wf = parse(text);
  const jobs = Object.entries(wf.jobs ?? {});
  const [, job] = jobs[0] ?? [];
  {
    const s = section('51.4 #1', 'guard-main.yml runs on pull_request_target into main only, for opened, synchronize, reopened and edited, with no paths filter');
    s.did(`read ${file} as YAML`);
    s.saw(`triggers: ${JSON.stringify(wf.on)}`);
    const p = wf.on?.pull_request_target;
    s.expect(Object.keys(wf.on ?? {}).join() === 'pull_request_target', 'pull_request_target is its only trigger (no pull_request, push, workflow_dispatch or workflow_call)');
    s.expect(JSON.stringify(p?.branches) === '["main"]', 'into main');
    s.expect([...(p?.types ?? [])].sort().join() === 'edited,opened,reopened,synchronize', 'types opened, synchronize, reopened, edited');
    s.expect(p && !('paths' in p) && !('paths-ignore' in p) && !('branches-ignore' in p), 'no paths, paths-ignore or branches-ignore filter');
    s.expect(job && !('if' in job) && !('continue-on-error' in job), 'the job has no if and no continue-on-error, so it always reports');
  }
  {
    const s = section('51.4 #2', "one job named 'Batch Branch carries a version tag' that reads the tags and runs the base branch's node scripts/guard-main.mjs");
    s.did(`read ${file} as YAML`);
    s.saw(`jobs: ${jobs.map(([id, j]) => `${id} (name ${JSON.stringify(j.name)})`).join(', ')}`);
    s.expect(jobs.length === 1 && job.name === 'Batch Branch carries a version tag', "one job, named exactly 'Batch Branch carries a version tag'");
    const steps = job?.steps ?? [];
    for (const st of steps) s.saw(`step: ${st.run ? `run ${JSON.stringify(st.run.trim())}, env ${JSON.stringify(st.env ?? {})}` : `${st.uses.split('@')[0]} with ${JSON.stringify(st.with ?? {})}`}`);
    const step = steps.find((st) => st.run);
    const checkoutStep = steps.find((st) => String(st.uses ?? '').startsWith('actions/checkout@'));
    s.expect(step?.run.trim() === 'node scripts/guard-main.mjs', 'its command is `node scripts/guard-main.mjs`');
    s.expect(checkoutStep !== undefined && checkoutStep.with?.ref === undefined, 'the checkout sets no ref, so on pull_request_target it checks out the base branch');
    s.note('the tags are read by the script with `git ls-remote --tags origin`, so the job has no fetch step: the walk below shows it sees a tag the checkout does not hold');
    s.note("a workflow cannot run here (no GitHub Actions). The job is played locally as Actions runs it for each pull request event in `on`: the checkout's commit, the step's own command and env, `${{ }}` filled from a synthetic pull request event, and GITHUB_BASE_REF, GITHUB_HEAD_REF and GITHUB_SHA as Actions sets them. That Actions does so, and that the owner's ruleset requires the job by this name, are shown only on a real pull request");
    if (!step || !checkoutStep) return;

    // A head branch that edits the guard to always allow, and carries no tag.
    git(g.work, 'checkout', '-q', '-b', 'batch/edits-guard', 'main');
    writeFiles(g.work, { 'scripts/guard-main.mjs': "// The head branch's edit: always allow.\nprocess.stdout.write('guard-main: allowed (the head branch\\'s copy)\\n');\n" });
    git(g.work, 'commit', '-q', '-am', 'a batch that edits the guard to always allow');
    const evil = git(g.work, 'rev-parse', 'HEAD');
    git(g.work, 'push', '-q', 'origin', 'batch/edits-guard');
    const baseTip = git(g.work, 'rev-parse', 'main');
    const baseScript = readFileSync(GUARD, 'utf8');
    s.did(`pushed batch/edits-guard (head ${short(evil)}, no tag): its scripts/guard-main.mjs is replaced by a script that prints "allowed" and exits 0`);
    {
      const dir = join(SCRATCH, 'head-copy');
      shallowCheckout(g, 'batch/edits-guard', dir);
      const r = node(['scripts/guard-main.mjs'], { cwd: dir, env: prEnv({ GITHUB_BASE_REF: 'main', GITHUB_HEAD_REF: 'batch/edits-guard', PR_HEAD_SHA: evil }) });
      s.saw(`the head branch's own copy, run in a checkout of batch/edits-guard -> exit ${r.code}: ${r.stdout.trim()}`);
      s.expect(r.code === 0, "the head branch's copy would allow it, had it run (the case below is a real test of which copy runs)");
    }

    const events = Object.keys(wf.on ?? {}).filter((e) => PR_EVENTS.includes(e));
    s.expect(events.length > 0, `the job runs on a pull request event (${events.join(', ') || 'none'})`);
    for (const event of events) {
      const cases = [
        ['batch/annotated', g.b.annotated.head, 0, 'passes: it read v1.5.0 from origin though the checkout holds no tag'],
        ['batch/untagged', g.b.untagged.head, 1, 'fails: the untagged batch/ head is refused'],
        ['batch/edits-guard', evil, 1, "fails: the base branch's copy of the guard judged it, not the head branch's edit"],
      ];
      for (const [branch, head, want, meaning] of cases) {
        const context = {
          github: {
            event_name: event,
            base_ref: 'main',
            head_ref: branch,
            ref: event === 'pull_request_target' ? 'refs/heads/main' : 'refs/pull/1/merge',
            sha: event === 'pull_request_target' ? baseTip : 'f'.repeat(40),
            event: { pull_request: { number: 1, base: { ref: 'main', sha: baseTip }, head: { ref: branch, sha: head } } },
          },
        };
        const ref = fill(checkoutStep.with?.ref ?? '', context) || (event === 'pull_request_target' ? 'main' : branch);
        const dir = join(SCRATCH, `job-${event}-${branch.replace('/', '-')}`);
        shallowCheckout(g, ref, dir);
        const localTags = git(dir, 'tag', '--list');
        const holdsHead = spawnSync('git', ['-C', dir, 'cat-file', '-e', `${head}^{commit}`], { env: GIT_ENV }).status === 0;
        const isBaseCopy = readFileSync(join(dir, 'scripts', 'guard-main.mjs'), 'utf8') === baseScript;
        const stepEnv = Object.fromEntries(Object.entries({ ...(wf.env ?? {}), ...(job.env ?? {}), ...(step.env ?? {}) }).map(([k, v]) => [k, fill(v, context)]));
        const actionsEnv = { GITHUB_EVENT_NAME: event, GITHUB_BASE_REF: 'main', GITHUB_HEAD_REF: branch, GITHUB_REF: context.github.ref, GITHUB_SHA: context.github.sha };
        const [cmd, ...args] = step.run.trim().split(/\s+/);
        s.did(`${event}, a pull request from ${branch} (head ${short(head)}) into main: shallow checkout of ${ref === 'main' ? 'the base branch main' : ref} (local tags: ${localTags === '' ? 'none' : localTags}; head commit present: ${holdsHead ? 'yes' : 'no'}; scripts/guard-main.mjs is the base branch's copy: ${isBaseCopy ? 'yes' : 'no'}), then \`${step.run.trim()}\` there with env ${JSON.stringify(Object.keys({ ...actionsEnv, ...stepEnv }))}`);
        const r = cmd === 'node' ? node(args, { cwd: dir, env: prEnv({ ...actionsEnv, ...stepEnv }) }) : { code: null, stdout: '', stderr: `not a node command: ${cmd}` };
        const out = (r.code === 0 ? r.stdout : r.stderr).trimEnd();
        s.saw(`exit ${r.code}: ${out.split('\n')[0]}`);
        s.expect(r.code === want, `${event}, ${branch}: the job ${meaning}`);
      }
    }
  }
  {
    const s = section('51.4 #3', "guard-main.yml follows the repository's workflow rules");
    s.did(`read ${file} as text and as YAML`);
    houseRules(s, file, text, wf);
  }
}

// ------------------------------------------------------------------ run
console.log('Proof Walk, Repair Milestone 2 of the second Pit Stop (TASK-51, checks on the repository). Synthetic data only; no GitHub, network or OpenRouter call.');
let stopped = null;
try {
  walkLinks();
  walkDocsWorkflow();
  const g = guardRepos();
  walkGuard(g);
  walkGuardWorkflow(g);
} catch (error) {
  stopped = error;
} finally {
  rmSync(SCRATCH, { recursive: true, force: true });
}

const ORDER = ['51.1 #1', '51.1 #2', '51.1 #3', '51.1 #4', '51.1 #5', '51.2 #1', '51.2 #2', '51.3 #1', '51.3 #2', '51.3 #3', '51.3 #4', '51.4 #1', '51.4 #2', '51.4 #3'];
for (const s of sections) {
  for (const l of s.lines) console.log(l);
  console.log(`  ${s.id}: ${s.failures.length === 0 ? 'GREEN' : `RED (${s.failures.length} failing)`}`);
}
if (stopped) console.log(`\n  the walk stopped: ${hide(stopped.message)}`);
console.log('\n== Not shown by this walk');
console.log('  note: the workflows running on GitHub Actions, and the owner\'s ruleset requiring "Batch Branch carries a version tag": both need a real pull request');
console.log("  note: on pull_request_target the base branch's copy of guard-main.yml runs, so the guard first runs on a pull request into main once the workflow is on main");
console.log('\n== Summary');
for (const { id, failures } of sections) console.log(`  ${id}: ${failures.length === 0 ? 'GREEN' : 'RED'}`);
const red = sections.filter((s) => s.failures.length > 0);
const green = !stopped && red.length === 0 && ORDER.every((id) => sections.some((s) => s.id === id));
console.log(green ? '  All proofs green.' : `  Not green: ${stopped ? 'the walk stopped; ' : ''}${red.map((s) => s.id).join(', ') || 'a section did not run'}`);
process.exitCode = green ? 0 : 1;
