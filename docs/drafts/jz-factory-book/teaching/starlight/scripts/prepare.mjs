// Copies the Markdown source (../src) into Starlight's content folder, converting what is
// tool-specific: the H1 becomes the title; GitHub alerts become Starlight asides;
// {{#quiz quiz.toml}} becomes a quiz placeholder (the TOML becomes public/quiz/<chapter>.json);
// ![alt](../diagrams/x.d2) (the diagram's source, so the link resolves in the repository) becomes a light and a dark picture; links to .md become .html.
import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'smol-toml';

const SRC = path.resolve('../src');
const OUT = path.resolve('src/content/docs');
fs.rmSync(OUT, { recursive: true, force: true });
fs.rmSync('public/quiz', { recursive: true, force: true });
fs.mkdirSync('public/quiz', { recursive: true });

const kinds = { NOTE: 'note', TIP: 'tip', WARNING: 'caution', CAUTION: 'danger', IMPORTANT: 'note' };
const esc = (t) => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function convert(md, rel) {
  const depth = rel.split('/').length - 1;
  const up = depth ? '../'.repeat(depth) : './';
  const chapter = rel.split('/')[0];
  const lines = md.split('\n');
  const h1 = lines.findIndex((l) => l.startsWith('# '));
  const title = lines[h1].slice(2).trim();
  lines.splice(h1, 1);
  const out = [];
  let inAlert = false;
  for (const line of lines) {
    const m = line.match(/^> \[!(\w+)\]\s*$/);
    if (m && m[1] === 'EXAMPLE') { out.push('<div class="jz-example">', ''); inAlert = 'example'; continue; }
    if (m) { out.push(`:::${kinds[m[1]] || 'note'}`); inAlert = true; continue; }
    if (inAlert && line.startsWith('>')) { out.push(line.replace(/^> ?/, '')); continue; }
    if (inAlert) { out.push(inAlert === 'example' ? '\n</div>' : ':::'); inAlert = false; }
    const q = line.match(/^\{\{#quiz (.+)\}\}$/);
    if (q) { out.push(`<div class="jz-quiz" data-src="${up}quiz/${chapter}.json"></div>`); continue; }
    const d = line.match(/^!\[([^\]]*)\]\(\.\.\/diagrams\/([\w-]+)\.d2\)$/);
    if (d) {
      const base = `${up}diagrams/${d[2]}`;
      out.push(`<figure class="jz-diagram" role="button" tabindex="0" aria-label="${esc(d[1])}: tap to enlarge">` +
        `<img class="dark:sl-hidden" src="${base}.light.svg" alt="${esc(d[1])}">` +
        `<img class="light:sl-hidden" src="${base}.dark.svg" alt="${esc(d[1])}">` +
        `<figcaption>${esc(d[1])} · tap to enlarge</figcaption></figure>`);
      continue;
    }
    out.push(line);
  }
  if (inAlert) out.push(inAlert === 'example' ? '\n</div>' : ':::');
  const body = out.join('\n').replace(/\]\(((?:\.\.\/|\.\/)*[\w/-]+)\.md(#[\w-]+)?\)/g, (_, p, h) => `](${p}.html${h || ''})`);
  return `---\ntitle: ${JSON.stringify(title)}\n---\n${body}`;
}

function walk(dir) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    const rel = path.relative(SRC, full).split(path.sep).join('/');
    if (fs.statSync(full).isDirectory()) { if (name !== 'diagrams') walk(full); continue; }
    if (name.endsWith('.md')) {
      const target = path.join(OUT, rel === 'README.md' ? 'index.md' : rel);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, convert(fs.readFileSync(full, 'utf8'), rel));
    } else if (name === 'quiz.toml') {
      const chapter = rel.split('/')[0];
      fs.writeFileSync(`public/quiz/${chapter}.json`, JSON.stringify(parse(fs.readFileSync(full, 'utf8'))));
    }
  }
}
walk(SRC);

// The page chat's book-wide context: what Claude should always know about the factory, whatever page is open.
// The page itself is added in the browser. Kept small on purpose (about 10k tokens): the primer, the glossary,
// the chapter summaries and the component cards. Markdown links are flattened to their text.
const BOOK = path.resolve('..', '..');
const flat = (t) => t.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/^---[\s\S]*?---\n/, '');
const vision = fs.readFileSync(path.join(BOOK, '01-vision.md'), 'utf8');
const primer = vision.slice(vision.indexOf('## The factory in one picture'), vision.indexOf('## For visuals', vision.indexOf('## The factory in one picture')));
const parts = [
  ['THE FACTORY IN ONE PICTURE (the book\'s primer)', primer],
  ['CHAPTER 1 SUMMARY: THE CONCEPTS', fs.readFileSync(path.join(SRC, '01-concepts/10-summary.md'), 'utf8')],
  ['CHAPTER 2 SUMMARY: THE COMPONENTS', fs.readFileSync(path.join(SRC, '02-components/10-summary.md'), 'utf8')],
  ['CHAPTER 3 SUMMARY: HOW THE COMPONENTS TALK', fs.readFileSync(path.join(SRC, '03-talk/11-summary.md'), 'utf8')],
  ['CHAPTER 4 SUMMARY: THE KEY FLOWS', fs.readFileSync(path.join(SRC, '04-flows/09-summary.md'), 'utf8')],
  ...fs.readdirSync(path.join(SRC, 'catalogue')).sort().map((f) => [`COMPONENT CARD: ${f.replace('.md', '')}`, fs.readFileSync(path.join(SRC, 'catalogue', f), 'utf8')]),
  ['GLOSSARY (every term, defined once)', fs.readFileSync(path.join(BOOK, 'glossary.md'), 'utf8')],
];
fs.mkdirSync('public/context', { recursive: true });
const book = parts.map(([h, t]) => `=== ${h} ===\n${flat(t).trim()}`).join('\n\n');
fs.writeFileSync('public/context/book.txt', book);
console.log(`content prepared; chat context ${Math.round(book.length / 1024)} KB`);
