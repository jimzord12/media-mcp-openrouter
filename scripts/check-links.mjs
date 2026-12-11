// Checks every relative link and heading anchor in the Markdown files Git tracks:
//   node scripts/check-links.mjs [root]   root defaults to the repository root
// Exit 0: every link resolves. Exit 1: broken links, one line each. Exit 2: the check did not run.
// Links with a scheme (https:, mailto:) are not fetched; anchors follow GitHub's heading slugs.
import { execFile } from 'node:child_process';
import { readFile, stat } from 'node:fs/promises';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

// The lines that are prose: outside fenced code blocks and a leading YAML front-matter block.
function proseLines(text) {
  const lines = text.split(/\r?\n/);
  const prose = [];
  let start = 0;
  if (/^---\s*$/.test(lines[0] ?? '')) {
    const end = lines.findIndex((line, index) => index > 0 && /^---\s*$/.test(line));
    if (end > 0) start = end + 1;
  }
  let fence = null;
  for (let index = start; index < lines.length; index += 1) {
    const line = lines[index];
    if (fence) {
      const close = /^\s*(`+|~+)\s*$/.exec(line);
      if (close && close[1][0] === fence.char && close[1].length >= fence.length) fence = null;
      continue;
    }
    const open = /^\s*(`{3,}|~{3,})/.exec(line);
    if (open) {
      fence = { char: open[1][0], length: open[1].length };
      continue;
    }
    prose.push({ line: index + 1, text: line });
  }
  return prose;
}

// Replaces each inline code span with a placeholder of the same length, so its text holds no link
// while the positions still point into the original line.
function maskCodeSpans(line) {
  let masked = '';
  let index = 0;
  while (index < line.length) {
    if (line[index] !== '`') {
      masked += line[index];
      index += 1;
      continue;
    }
    let runEnd = index;
    while (line[runEnd] === '`') runEnd += 1;
    const length = runEnd - index;
    let close = -1;
    let search = runEnd;
    while (search < line.length) {
      if (line[search] !== '`') {
        search += 1;
        continue;
      }
      let end = search;
      while (line[end] === '`') end += 1;
      if (end - search === length) {
        close = end;
        break;
      }
      search = end;
    }
    if (close === -1) {
      masked += line.slice(index, runEnd);
      index = runEnd;
    } else {
      masked += '\u0000'.repeat(close - index);
      index = close;
    }
  }
  return masked;
}

function isEscaped(text, index) {
  let backslashes = 0;
  for (let at = index - 1; at >= 0 && text[at] === '\\'; at -= 1) backslashes += 1;
  return backslashes % 2 === 1;
}

// Parses the `(target ...)` part that starts at `open`. Returns the target's bounds, or null.
function parseDestination(text, open) {
  let index = open + 1;
  while (text[index] === ' ' || text[index] === '\t') index += 1;
  let start;
  let end;
  if (text[index] === '<') {
    const close = text.indexOf('>', index + 1);
    if (close === -1 || text.slice(index + 1, close).includes('<')) return null;
    start = index + 1;
    end = close;
    index = close + 1;
  } else {
    start = index;
    let depth = 0;
    while (index < text.length) {
      const char = text[index];
      if (char === '\\') {
        index += 2;
        continue;
      }
      if (/\s/.test(char)) break;
      if (char === '(') depth += 1;
      if (char === ')') {
        if (depth === 0) break;
        depth -= 1;
      }
      index += 1;
    }
    end = Math.min(index, text.length);
  }
  if (text[index] === ')') return { start, end };
  // After whitespace comes an optional title; the link still needs its closing parenthesis.
  if (text.indexOf(')', index) === -1) return null;
  return { start, end };
}

function isSkipped(target) {
  return target === '' || target === '#' || /^[A-Za-z][A-Za-z0-9+.-]*:/.test(target);
}

export function findLinks(text) {
  const links = [];
  for (const { line, text: raw } of proseLines(text)) {
    const masked = maskCodeSpans(raw);
    for (let open = 0; open < masked.length; open += 1) {
      if (masked[open] !== '[' || isEscaped(masked, open)) continue;
      let depth = 0;
      let close = -1;
      for (let index = open + 1; index < masked.length; index += 1) {
        const char = masked[index];
        if (char === '\\') {
          index += 1;
          continue;
        }
        if (char === '[') depth += 1;
        if (char === ']') {
          if (depth === 0) {
            close = index;
            break;
          }
          depth -= 1;
        }
      }
      if (close === -1 || masked[close + 1] !== '(') continue;
      const destination = parseDestination(masked, close + 1);
      if (!destination) continue;
      const target = raw.slice(destination.start, destination.end);
      if (!isSkipped(target)) links.push({ line, target });
    }
  }
  return links;
}

export function headingSlugs(text) {
  const seen = new Map();
  const slugs = [];
  for (const { text: line } of proseLines(text)) {
    const heading = /^ {0,3}#{1,6}(?:[ \t]+(.*))?$/.exec(line);
    if (!heading) continue;
    const content = (heading[1] ?? '').replace(/(?:^|[ \t]+)#+[ \t]*$/, '').trim();
    const base = content.toLowerCase().replace(/[^\p{L}\p{M}\p{N} _-]/gu, '').replaceAll(' ', '-');
    // As GitHub's slugger: a taken slug gets the next `-n` of its base that no heading holds yet.
    let slug = base;
    while (seen.has(slug)) {
      seen.set(base, seen.get(base) + 1);
      slug = `${base}-${seen.get(base)}`;
    }
    seen.set(slug, 0);
    slugs.push(slug);
  }
  return slugs;
}

export async function listMarkdownFiles(root) {
  let stdout;
  try {
    ({ stdout } = await execFileAsync('git', ['-C', root, 'ls-files', '-z', '--', '*.md'], {
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
    }));
  } catch (error) {
    const message = (error.stderr || error.message || String(error)).trim().split(/\r?\n/)[0];
    throw new Error(`cannot list the Markdown files in ${root}: ${message}`);
  }
  return stdout.split('\0').filter((path) => path !== '');
}

function decodePart(part) {
  try {
    return decodeURIComponent(part);
  } catch {
    return part;
  }
}

export async function checkLinks(root) {
  const base = resolve(root);
  const statCache = new Map();
  const slugCache = new Map();

  const statOf = async (path) => {
    if (!statCache.has(path)) statCache.set(path, await stat(path).catch(() => null));
    return statCache.get(path);
  };
  const readText = async (path) => {
    try {
      return await readFile(path, 'utf8');
    } catch (error) {
      const shown = relative(base, path).split('\\').join('/');
      throw new Error(`cannot read ${shown}: ${error.message}`);
    }
  };
  const slugsOf = async (path) => {
    if (!slugCache.has(path)) slugCache.set(path, new Set(headingSlugs(await readText(path))));
    return slugCache.get(path);
  };

  let files = 0;
  let links = 0;
  const broken = [];
  for (const file of await listMarkdownFiles(root)) {
    const path = join(base, file);
    let text;
    try {
      text = await readFile(path, 'utf8');
    } catch (error) {
      // A tracked file deleted from the working tree is not there to check.
      if (error.code === 'ENOENT' || error.code === 'ENOTDIR') continue;
      throw new Error(`cannot read ${file}: ${error.message}`);
    }
    files += 1;
    slugCache.set(path, new Set(headingSlugs(text)));
    for (const { line, target } of findLinks(text)) {
      links += 1;
      const hash = target.indexOf('#');
      const pathPart = decodePart(hash === -1 ? target : target.slice(0, hash));
      const anchor = hash === -1 ? '' : decodePart(target.slice(hash + 1));
      let resolved = path;
      if (pathPart !== '') {
        resolved = pathPart.startsWith('/') ? resolve(base, `.${pathPart}`) : resolve(dirname(path), pathPart);
        const inside = relative(base, resolved);
        const leaves = inside === '..' || inside.startsWith(`..${sep}`) || isAbsolute(inside);
        const info = leaves ? null : await statOf(resolved);
        if (!info) {
          broken.push({ file, line, target, reason: 'missing file' });
          continue;
        }
        if (anchor === '' || !info.isFile() || !pathPart.endsWith('.md')) continue;
      } else if (anchor === '') {
        continue;
      }
      if (!(await slugsOf(resolved)).has(anchor)) broken.push({ file, line, target, reason: 'missing anchor' });
    }
  }
  return { files, links, broken };
}

async function main(args) {
  if (args.length > 1 || args.some((arg) => arg.startsWith('-'))) {
    console.error('usage: node scripts/check-links.mjs [root]');
    return 2;
  }
  const root = resolve(args.length === 1 ? args[0] : fileURLToPath(new URL('..', import.meta.url)));
  let result;
  try {
    result = await checkLinks(root);
  } catch (error) {
    console.error(`check-links: ${error.message}`);
    return 2;
  }
  const { files, links, broken } = result;
  if (broken.length === 0) {
    console.log(`check-links: ${files} files, ${links} links, all resolve`);
    return 0;
  }
  for (const { file, line, target, reason } of broken) console.log(`${file}:${line}: ${target} (${reason})`);
  console.log(`check-links: ${broken.length} broken links of ${links} in ${files} files`);
  return 1;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  process.exitCode = await main(process.argv.slice(2));
}
