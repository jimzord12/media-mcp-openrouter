import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseAllDocuments, stringify } from 'yaml';

// Criterion P7 of the v1 shared-service spec (section 6): no workflow step can make a paid
// OpenRouter call, and no workflow holds an OpenRouter key. So no key and no string value, at any
// depth, of any workflow file directly in .github/workflows names OpenRouter. Comments do not
// count: ci.yml's header says it makes no OpenRouter calls, and that is right.

const repoRoot = fileURLToPath(new URL('..', import.meta.url));
const workflowsDir = join(repoRoot, '.github', 'workflows');
const OPENROUTER = /openrouter/i;

// Every key and string value naming OpenRouter in the parsed documents of TEXT, with its path.
function openrouterMentions(text) {
  const found = [];
  const walk = (node, path) => {
    if (typeof node === 'string') {
      if (OPENROUTER.test(node)) found.push(`${path.join('.')}: ${node.trim().split('\n')[0]}`);
    } else if (Array.isArray(node)) {
      node.forEach((item, i) => walk(item, [...path, i]));
    } else if (node !== null && typeof node === 'object') {
      for (const [key, value] of Object.entries(node)) {
        if (OPENROUTER.test(key)) found.push(`${[...path, key].join('.')} (a key)`);
        walk(value, [...path, key]);
      }
    }
  };
  for (const doc of parseAllDocuments(text)) {
    assert.deepEqual(doc.errors, [], 'the workflow parses');
    walk(doc.toJS(), []);
  }
  return found;
}

const workflowFiles = () => readdirSync(workflowsDir).filter((name) => /\.ya?ml$/.test(name)).sort();

test('no workflow names OpenRouter in any key or string value', () => {
  const files = workflowFiles();
  for (const expected of ['agents.yml', 'ci.yml', 'release.yml']) assert.ok(files.includes(expected), `${expected} is read`);
  for (const name of files) {
    assert.deepEqual(openrouterMentions(readFileSync(join(workflowsDir, name), 'utf8')), [], name);
  }
});

// The check itself, on the real ci.yml with an OpenRouter key or call added, and with only a comment.
const ci = () => parseAllDocuments(readFileSync(join(workflowsDir, 'ci.yml'), 'utf8'))[0].toJS();
const firstJob = (workflow) => Object.values(workflow.jobs)[0];

test('the check finds an OpenRouter key in a job env, and the name in a step run line', () => {
  const withKey = ci();
  firstJob(withKey).env = { ...firstJob(withKey).env, OPENROUTER_API_KEY: '${{ secrets.OPENROUTER_API_KEY }}' };
  const keyFound = openrouterMentions(stringify(withKey));
  assert.equal(keyFound.length, 2, keyFound.join('\n'));
  assert.ok(keyFound.some((line) => line.endsWith('env.OPENROUTER_API_KEY (a key)')));
  assert.ok(keyFound.some((line) => line.includes('${{ secrets.OPENROUTER_API_KEY }}')));

  const withRun = ci();
  const step = firstJob(withRun).steps.find((s) => typeof s.run === 'string');
  step.run += '\ncurl -sS https://openrouter.ai/api/v1/models > /dev/null\n';
  const runFound = openrouterMentions(stringify(withRun));
  assert.equal(runFound.length, 1, runFound.join('\n'));
  assert.match(runFound[0], /\.run: /);
});

test('the check ignores a comment that names OpenRouter', () => {
  const text = readFileSync(join(workflowsDir, 'ci.yml'), 'utf8');
  assert.match(text, /^#.*OpenRouter/m, "ci.yml's header comment names OpenRouter");
  assert.deepEqual(openrouterMentions(`${text}\n# calls OpenRouter: never\n`), []);
});
