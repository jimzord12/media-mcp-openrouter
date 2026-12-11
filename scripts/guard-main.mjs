// Refuses a pull request from a batch/ branch into main unless its head commit carries the
// Release's version tag: .github/workflows/guard-main.yml runs it as a required check. It prints only
// the base, the head branch, the head commit, the remote and the version tags it found.
//   node scripts/guard-main.mjs [remote]   remote defaults to origin (a name, URL or path)
// Exit 0: allowed, or the guard does not apply. Exit 1: refused, including when it could not run.
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

// The same pattern as VERSION in scripts/release-validate.mjs, which does not export it.
export const VERSION_TAG = /^v[0-9]+\.[0-9]+\.[0-9]+$/;

// Set by the workflow from the pull request's head commit: GITHUB_SHA is not the head commit there
// (on pull_request_target it is the base branch's last commit).
export const HEAD_SHA_VAR = 'PR_HEAD_SHA';

const INPUTS = Object.freeze(['GITHUB_BASE_REF', 'GITHUB_HEAD_REF', HEAD_SHA_VAR]);
const FULL_SHA = /^[0-9a-f]{40}([0-9a-f]{24})?$/;
const TAGS_PREFIX = 'refs/tags/';
const PEELED = '^{}';

function firstLine(text) {
  return String(text).split(/\r?\n/)[0];
}

// True for a pull request from a batch/ branch into main, the only one the guard checks.
export function guardApplies(base, head) {
  return base === 'main' && typeof head === 'string' && head.startsWith('batch/');
}

// The version tags git ls-remote's output puts on sha, in order of first appearance. An annotated
// tag counts by its peeled line, a lightweight one by its plain line.
export function versionTagsOn(lsRemoteOutput, sha) {
  if (typeof lsRemoteOutput !== 'string' || typeof sha !== 'string' || sha === '') return [];
  const tags = [];
  for (const raw of lsRemoteOutput.split('\n')) {
    const line = raw.endsWith('\r') ? raw.slice(0, -1) : raw;
    const fields = line.split('\t');
    if (fields.length !== 2) continue;
    const [lineSha, ref] = fields;
    if (lineSha !== sha || !ref.startsWith(TAGS_PREFIX)) continue;
    let name = ref.slice(TAGS_PREFIX.length);
    if (name.endsWith(PEELED)) name = name.slice(0, -PEELED.length);
    if (VERSION_TAG.test(name) && !tags.includes(name)) tags.push(name);
  }
  return tags;
}

// The stdout of git ls-remote --tags <remote>, run without a shell and without a credential prompt.
export async function readRemoteTags(remote = 'origin', cwd = process.cwd()) {
  // A remote that git could read as an option never reaches it.
  if (typeof remote !== 'string' || remote === '' || remote.startsWith('-')) {
    throw new Error(`could not read the tags of ${remote}: not a remote`);
  }
  try {
    const { stdout } = await execFileAsync('git', ['ls-remote', '--tags', remote], {
      cwd,
      env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
      maxBuffer: 64 * 1024 * 1024,
      windowsHide: true,
    });
    return stdout;
  } catch (error) {
    const stderr = typeof error?.stderr === 'string' ? error.stderr.trim() : '';
    const reason = stderr === '' ? firstLine(error?.message ?? error) : firstLine(stderr);
    throw new Error(`could not read the tags of ${remote}: ${reason}`);
  }
}

// Decides the pull request in env. Never rejects: anything that goes wrong is a refusal.
export async function guardMain(env, { remote = 'origin', readTags = readRemoteTags } = {}) {
  try {
    const value = (name) => {
      const input = env[name];
      return typeof input === 'string' && input !== '' ? input : null;
    };
    const missing = INPUTS.filter((name) => value(name) === null);
    if (missing.length > 0) {
      return {
        code: 1,
        message: `guard-main: refused: missing ${missing.join(', ')} in the pull request's environment`,
      };
    }
    const base = value('GITHUB_BASE_REF');
    const head = value('GITHUB_HEAD_REF');
    const sha = value(HEAD_SHA_VAR);
    if (!FULL_SHA.test(sha)) {
      return { code: 1, message: `guard-main: refused: ${HEAD_SHA_VAR} is not a full commit SHA` };
    }
    if (!guardApplies(base, head)) {
      return { code: 0, message: `guard-main: does not apply (base ${base}, head ${head}); allowed` };
    }
    let output;
    try {
      output = await readTags(remote);
    } catch (error) {
      return {
        code: 1,
        message:
          `guard-main: refused: ${firstLine(error instanceof Error ? error.message : error)}\n` +
          'The check could not run; re-run it once the tags can be read.',
      };
    }
    const tags = versionTagsOn(output, sha);
    if (tags.length > 0) {
      return {
        code: 0,
        message: `guard-main: ${head} carries version tag ${tags.join(', ')} on its head commit; allowed`,
      };
    }
    return {
      code: 1,
      message:
        `guard-main: refused: ${head}: the Release's version tag is missing on its head commit ${sha}.\n` +
        'Tag the commit the owner approved, as Version Tagging in jz-software-factory/phases/release.md says, then re-run this check.',
    };
  } catch {
    return { code: 1, message: 'guard-main: refused: the check failed unexpectedly' };
  }
}

async function main(args) {
  if (args.length > 1 || args.some((arg) => arg.startsWith('-'))) {
    console.error('usage: node scripts/guard-main.mjs [remote]');
    return 1;
  }
  const remote = args.length === 1 ? args[0] : 'origin';
  const { code, message } = await guardMain(process.env, { remote });
  (code === 0 ? process.stdout : process.stderr).write(`${message}\n`);
  return code;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  process.exitCode = await main(process.argv.slice(2));
}
