// Deletes the media-mcp package's build-<SHA> versions beyond the newest five and older than 30 days:
// the last step of release.yml's push build runs it. A version 30 days old or younger, or dated
// after the run's time, is kept; the run's time is read once from the runner's clock. A version
// with any other tag (a version tag, latest, none) is never deleted nor counted. Any doubt about
// the listing or the clock stops it before a deletion. It prints one line of counts and fixed
// words, never a value it read.
//   node scripts/prune-build-images.mjs   exits 0 when done, 1 on any failure or error
// Reads GH_TOKEN, OWNER, OWNER_TYPE (User or Organization) and GITHUB_API_URL.
import { fileURLToPath } from 'node:url';

export const PACKAGE = 'media-mcp';
export const KEEP = 5;
export const PER_PAGE = 100;
export const MAX_PAGES = 50;
export const BUILD_TAG = /^build-[0-9a-f]{40}$/;

const OWNER_SEGMENTS = { User: 'users', Organization: 'orgs' };
const OWNER_NAME = /^[A-Za-z0-9][A-Za-z0-9-]{0,38}$/;
const TOKEN = /^[\x21-\x7e]+$/;
const API_URL = /^https:\/\/[A-Za-z0-9.-]+(:[0-9]+)?(\/[A-Za-z0-9._~-]+)*$|^http:\/\/127\.0\.0\.1:[0-9]+$/;
const API_VERSION = '2022-11-28';
const DEFAULT_API_URL = 'https://api.github.com';
const MAX_AGE_MS = 30 * 86_400_000;
const ISO_TIME = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(\.\d{1,9})?(Z|([+-])(\d{2}):(\d{2}))$/;

function isObject(value) {
  return typeof value === 'object' && value !== null;
}

// True only for a version whose tags are one or more build-<SHA> tags and nothing else.
export function isBuildOnly(v) {
  try {
    if (!isObject(v) || !isObject(v.metadata) || !isObject(v.metadata.container)) return false;
    const tags = v.metadata.container.tags;
    if (!Array.isArray(tags) || tags.length < 1) return false;
    return tags.every((tag) => typeof tag === 'string' && BUILD_TAG.test(tag));
  } catch {
    return false;
  }
}

function isLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

// The instant of an ISO time as [whole seconds since the epoch, nanoseconds], or null when the
// value is not a real date and time in the one accepted form.
function readInstant(value) {
  if (typeof value !== 'string') return null;
  const match = ISO_TIME.exec(value);
  if (!match) return null;
  const [year, month, day, hour, minute, second] = match.slice(1, 7).map(Number);
  if (month < 1 || month > 12) return null;
  const daysInMonth = [31, isLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
  if (day < 1 || day > daysInMonth) return null;
  if (hour > 23 || minute > 59 || second > 59) return null;
  let offset = 0;
  if (match[8] !== 'Z') {
    const offsetHour = Number(match[10]);
    const offsetMinute = Number(match[11]);
    if (offsetHour > 23 || offsetMinute > 59) return null;
    offset = (match[9] === '-' ? -1 : 1) * (offsetHour * 3600 + offsetMinute * 60);
  }
  // setUTCFullYear keeps years 0-99 as given, which Date.UTC would move to the 1900s.
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(hour, minute, second, 0);
  const seconds = date.getTime() / 1000 - offset;
  const nanos = match[7] === undefined ? 0 : Number(match[7].slice(1).padEnd(9, '0'));
  return [seconds, nanos];
}

// The cutoff 30 days before the run's time now (ms since the epoch, a fraction dropped) as
// [whole seconds, nanoseconds], split exactly, also for a negative time.
function cutoffInstant(now) {
  const cutoff = Math.floor(now) - MAX_AGE_MS;
  const millis = ((cutoff % 1000) + 1000) % 1000;
  return [(cutoff - millis) / 1000, millis * 1_000_000];
}

// The build versions beyond the newest KEEP and older than 30 days before now, oldest first, as
// the same objects. A now that is not a finite number throws, and so does a build version with a
// bad id or created_at, or an id shared with another, so nothing is deleted.
export function selectForDeletion(versions, now) {
  if (!Array.isArray(versions)) throw new Error('selectForDeletion: the listing is not an array');
  if (typeof now !== 'number' || !Number.isFinite(now)) {
    throw new Error('selectForDeletion: the run time is not a finite number');
  }
  const [cutoffSeconds, cutoffNanos] = cutoffInstant(now);
  const builds = versions.filter(isBuildOnly);
  const ids = new Set();
  const entries = builds.map((version) => {
    const id = version.id;
    const instant = readInstant(version.created_at);
    if (!Number.isSafeInteger(id) || id < 1 || instant === null || ids.has(id)) {
      throw new Error('selectForDeletion: a build version has a bad or repeated id or time');
    }
    ids.add(id);
    return { version, id, instant };
  });
  // Newest first: the later instant, then on an equal instant the higher id.
  entries.sort(
    (a, b) => b.instant[0] - a.instant[0] || b.instant[1] - a.instant[1] || b.id - a.id,
  );
  // Old: an instant strictly before the cutoff. Exactly 30 days, or later, is kept.
  const isOld = ([seconds, nanos]) =>
    seconds < cutoffSeconds || (seconds === cutoffSeconds && nanos < cutoffNanos);
  return entries
    .slice(KEEP)
    .filter((entry) => isOld(entry.instant))
    .reverse()
    .map((entry) => entry.version);
}

function result(fields) {
  return {
    ok: false,
    failed: null,
    detail: null,
    found: 0,
    kept: 0,
    young: 0,
    picked: 0,
    deleted: 0,
    ...fields,
  };
}

function isConfigValid({ token, owner, ownerType, apiUrl }) {
  return (
    typeof ownerType === 'string' &&
    Object.hasOwn(OWNER_SEGMENTS, ownerType) &&
    typeof owner === 'string' &&
    OWNER_NAME.test(owner) &&
    typeof token === 'string' &&
    TOKEN.test(token) &&
    typeof apiUrl === 'string' &&
    API_URL.test(apiUrl)
  );
}

// One request, awaited. Returns { status, response } with an integer status 100-599, or null
// when fetch threw, rejected or answered without one.
async function request(fetchFn, url, method, token) {
  let response;
  try {
    response = await fetchFn(url, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': API_VERSION,
      },
      redirect: 'error',
    });
    const status = response.status;
    if (!Number.isInteger(status) || status < 100 || status > 599) return null;
    return { status, response };
  } catch {
    return null;
  }
}

// Every active version of the package, all pages joined in order, or { failed, detail }.
async function listVersions(fetchFn, base, token) {
  const versions = [];
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const answer = await request(fetchFn, `${base}?per_page=${PER_PAGE}&page=${page}&state=active`, 'GET', token);
    if (answer === null) return { failed: 'list', detail: 'network' };
    if (answer.status !== 200) return { failed: 'list', detail: `HTTP ${answer.status}` };
    let entries;
    try {
      const text = await answer.response.text();
      if (typeof text !== 'string') throw new Error('not text');
      entries = JSON.parse(text);
    } catch {
      return { failed: 'list', detail: 'body' };
    }
    if (!Array.isArray(entries)) return { failed: 'list', detail: 'body' };
    versions.push(...entries);
    if (entries.length !== PER_PAGE) return { versions };
  }
  return { failed: 'list', detail: 'pages' };
}

// Lists the package's versions, picks the build versions beyond the newest KEEP and older than 30
// days before now and deletes them oldest first, stopping at the first deletion that fails. It
// never reads the clock: now comes from the caller. Always resolves; writes nothing.
export async function pruneBuildImages(options) {
  try {
    const { fetch: fetchFn, token, owner, ownerType, apiUrl, now } = options ?? {};
    if (typeof fetchFn !== 'function' || !isConfigValid({ token, owner, ownerType, apiUrl })) {
      return result({ failed: 'config' });
    }
    const base = `${apiUrl}/${OWNER_SEGMENTS[ownerType]}/${owner}/packages/container/${PACKAGE}/versions`;

    const listing = await listVersions(fetchFn, base, token);
    if (listing.failed) return result({ failed: listing.failed, detail: listing.detail });

    const found = listing.versions.filter(isBuildOnly).length;
    let picked;
    try {
      picked = selectForDeletion(listing.versions, now);
    } catch {
      return result({ failed: 'select', found, kept: found });
    }
    // Young: the build versions past the first KEEP that are kept for being 30 days old or younger.
    const young = Math.max(found - KEEP, 0) - picked.length;
    const counts = { found, kept: found - picked.length, young, picked: picked.length };

    let deleted = 0;
    for (const version of picked) {
      const answer = await request(fetchFn, `${base}/${version.id}`, 'DELETE', token);
      if (answer === null) return result({ ...counts, failed: 'delete', detail: 'network', deleted });
      if (answer.status !== 204) {
        return result({ ...counts, failed: 'delete', detail: `HTTP ${answer.status}`, deleted });
      }
      deleted += 1;
    }
    return result({ ...counts, ok: true, deleted });
  } catch {
    return result({ failed: 'error' });
  }
}

function describe(outcome) {
  const counts =
    `build versions found ${outcome.found}, kept ${outcome.kept}, young ${outcome.young}, ` +
    `deleted ${outcome.deleted}`;
  if (outcome.ok === true) return { line: `prune-build-images: ${counts}\n`, code: 0 };
  const detail = outcome.detail === null ? '' : ` (${outcome.detail})`;
  return {
    line: `prune-build-images: failed: ${outcome.failed}${detail}; ${counts} of ${outcome.picked}\n`,
    code: 1,
  };
}

async function main() {
  // Any argument is refused, so no request is made.
  if (process.argv.length > 2) return describe(result({ failed: 'config' }));
  const env = process.env;
  const apiUrl = env.GITHUB_API_URL === undefined || env.GITHUB_API_URL === '' ? DEFAULT_API_URL : env.GITHUB_API_URL;
  // The run's time, read once and passed on unchanged: a bad clock fails the selection.
  const now = Date.now();
  const outcome = await pruneBuildImages({
    fetch: globalThis.fetch,
    token: env.GH_TOKEN,
    owner: env.OWNER,
    ownerType: env.OWNER_TYPE,
    apiUrl,
    now,
  });
  return describe(outcome);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const errorLine = 'prune-build-images: failed: error\n';
  main()
    .catch(() => ({ line: errorLine, code: 1 }))
    .then(({ line, code }) => {
      (code === 0 ? process.stdout : process.stderr).write(line);
      process.exitCode = code;
    })
    .catch(() => {
      process.exitCode = 1;
    });
}
