// Refuses a dispatched release run unless its ref, commit, actors and inputs are all valid: the
// `validate` job and the first steps of every other job of release.yml run it. It prints only
// "passed" or the name of the check that refused, never a value from the environment.
//   node scripts/release-validate.mjs   exits 0 on pass, 1 on any refusal or error
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const CHECKS = Object.freeze([
  'actor',
  'triggering-actor',
  'ref-type',
  'ref-name',
  'input-expected-commit',
  'commit',
  'on-main',
  'input-mode',
  'input-checks',
  'input-persist-from',
  'input-rolled-back-from',
  'input-since',
]);

const VERSION = /^v[0-9]+\.[0-9]+\.[0-9]+$/;
const FULL_SHA = /^[0-9a-f]{40}$/;
const MODES = new Set(['deploy', 'rollback', 'pause', 'restart', 'smoke', 'logs']);
const CHECK_LEVELS = new Set(['basic', 'full']);
const ISO_TIME = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(\.\d{1,9})?(Z|[+-](\d{2}):(\d{2}))$/;

// A missing or undefined key is ''. Any other non-string value throws, so the check reading it
// refuses: a value of the wrong kind is never taken as empty.
function read(env, key) {
  const value = Object.hasOwn(env, key) ? env[key] : undefined;
  if (value === undefined) return '';
  if (typeof value !== 'string') throw new Error('not a string');
  return value;
}

function allowList(env) {
  return read(env, 'RELEASE_ACTORS')
    .split(',')
    .map((entry) => entry.trim().toLowerCase())
    .filter((entry) => entry !== '');
}

function isAllowedActor(env, key) {
  const actor = read(env, key);
  if (actor === '' || actor.toLowerCase().endsWith('[bot]')) return false;
  return allowList(env).includes(actor.toLowerCase());
}

function isLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function isValidTime(value) {
  const match = ISO_TIME.exec(value);
  if (!match) return false;
  const [year, month, day, hour, minute, second] = match.slice(1, 7).map(Number);
  if (month < 1 || month > 12) return false;
  const daysInMonth = [31, isLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
  if (day < 1 || day > daysInMonth) return false;
  if (hour > 23 || minute > 59 || second > 59) return false;
  if (match[8] !== 'Z' && (Number(match[9]) > 23 || Number(match[10]) > 59)) return false;
  return true;
}

// One function per name in CHECKS, each returning true only when the check passes.
const RULES = {
  actor: (env) => isAllowedActor(env, 'GITHUB_ACTOR'),
  'triggering-actor': (env) => isAllowedActor(env, 'GITHUB_TRIGGERING_ACTOR'),
  'ref-type': (env) => read(env, 'GITHUB_REF_TYPE') === 'tag',
  'ref-name': (env) => VERSION.test(read(env, 'GITHUB_REF_NAME')),
  'input-expected-commit': (env) => FULL_SHA.test(read(env, 'INPUT_EXPECTED_COMMIT')),
  commit: (env) => read(env, 'GITHUB_SHA') === read(env, 'INPUT_EXPECTED_COMMIT'),
  'on-main': (env, isOnMain) => isOnMain(read(env, 'GITHUB_SHA')) === true,
  'input-mode': (env) => MODES.has(read(env, 'INPUT_MODE')),
  'input-checks': (env) => CHECK_LEVELS.has(read(env, 'INPUT_CHECKS')),
  'input-persist-from': (env) => {
    const value = read(env, 'INPUT_PERSIST_FROM');
    return value === '' || VERSION.test(value);
  },
  'input-rolled-back-from': (env) => {
    const value = read(env, 'INPUT_ROLLED_BACK_FROM');
    if (value === '') return read(env, 'INPUT_MODE') !== 'rollback';
    return VERSION.test(value);
  },
  'input-since': (env) => {
    const value = read(env, 'INPUT_SINCE');
    if (value === '') return read(env, 'INPUT_MODE') !== 'logs';
    return isValidTime(value);
  },
};

// Runs the checks in CHECKS order and stops at the first refusal. A check that throws refuses.
export function validateRelease(env, isOnMain) {
  for (const check of CHECKS) {
    let passed = false;
    try {
      passed = RULES[check](env, isOnMain) === true;
    } catch {
      passed = false;
    }
    if (!passed) return { ok: false, check };
  }
  return { ok: true };
}

// True when sha is an ancestor of (or is) origin/main in cwd's repository. Any answer git cannot
// give cleanly throws, and the error never names the sha.
export function gitIsOnMain(sha, cwd = process.cwd()) {
  // Only a full hex object name reaches git, so the argument can never be read as an option.
  if (typeof sha !== 'string' || !/^[0-9a-f]{40}(?:[0-9a-f]{24})?$/.test(sha)) {
    throw new Error('gitIsOnMain: not a full commit SHA');
  }
  const result = spawnSync('git', ['merge-base', '--is-ancestor', sha, 'refs/remotes/origin/main'], {
    cwd,
    shell: false,
    stdio: 'ignore',
  });
  if (result.error) throw new Error('gitIsOnMain: git could not run');
  if (result.signal !== null) throw new Error('gitIsOnMain: git was stopped by a signal');
  if (result.status === 0) return true;
  if (result.status === 1) return false;
  throw new Error('gitIsOnMain: git could not answer');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  let line;
  let code;
  try {
    const result = validateRelease(process.env, (sha) => gitIsOnMain(sha));
    if (result.ok === true) {
      line = 'release-validate: passed\n';
      code = 0;
    } else {
      line = `release-validate: refused: ${CHECKS.includes(result.check) ? result.check : 'error'}\n`;
      code = 1;
    }
  } catch {
    line = 'release-validate: refused: error\n';
    code = 1;
  }
  (code === 0 ? process.stdout : process.stderr).write(line);
  process.exitCode = code;
}
