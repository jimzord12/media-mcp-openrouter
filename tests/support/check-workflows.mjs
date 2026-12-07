// Finds the workflows that may reach a GitHub Environment: only `release.yml` may hold an `environment:` key
// (spec 4.1, rows T15 and T18), and a file the check cannot read or parse fails it, so it fails closed.
// It lives under tests/support/ because the `yaml` package is a dev dependency for tests only; root `npm test` runs it.
import { readdir, readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { isAlias, isScalar, parseAllDocuments, visit } from 'yaml';

const EXEMPT = 'release.yml';
const WORKFLOW_NAME = /\.ya?ml$/i;
const KEY = 'environment';

function firstLine(text) {
  return String(text).split(/\r?\n/, 1)[0];
}

function unparseable(file, why) {
  return { file, reason: 'unparseable', message: `${file}: cannot be parsed as YAML: ${firstLine(why)}` };
}

function holdsEnvironmentKey(doc) {
  let found = false;
  visit(doc, {
    Pair(_, pair) {
      const key = isAlias(pair.key) ? pair.key.resolve(doc) : pair.key;
      if (isScalar(key) && key.value === KEY) {
        found = true;
        return visit.BREAK;
      }
      return undefined;
    },
  });
  return found;
}

async function checkFile(dir, file) {
  const path = join(dir, file);
  let text;
  try {
    const info = await stat(path);
    if (info.isDirectory()) return null;
    if (!info.isFile()) return unparseable(file, 'not a regular file');
    text = new TextDecoder('utf-8', { fatal: true }).decode(await readFile(path));
  } catch (error) {
    return unparseable(file, `cannot be read: ${error.code ?? error.message}`);
  }

  const docs = parseAllDocuments(text);
  const errors = [...(docs.errors ?? []), ...docs.flatMap((doc) => doc.errors)];
  if (errors.length > 0) return unparseable(file, errors[0].message);

  if (file === EXEMPT) return null;
  if (docs.some(holdsEnvironmentKey)) {
    return { file, reason: 'environment-key', message: `${file}: holds an environment key; only ${EXEMPT} may` };
  }
  return null;
}

export async function checkWorkflows(dir) {
  let info;
  try {
    info = await stat(dir);
  } catch (error) {
    throw new Error(`Workflows directory ${dir} cannot be read: ${error.code ?? error.message}`);
  }
  if (!info.isDirectory()) throw new Error(`Workflows directory ${dir} is not a directory`);

  const names = (await readdir(dir)).filter((name) => WORKFLOW_NAME.test(name));
  const results = await Promise.all(names.map((name) => checkFile(dir, name)));
  return results.filter(Boolean).sort((a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : 0));
}
