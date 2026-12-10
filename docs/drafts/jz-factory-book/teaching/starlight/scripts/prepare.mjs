// Copies the Markdown source (../src) into Starlight's content folder, converting what is
// tool-specific: the H1 becomes the title; GitHub alerts become Starlight asides;
// {{#quiz quiz.toml}} becomes a quiz placeholder (the TOML becomes public/quiz/<chapter>.json);
// ![alt](diagrams/x.svg) becomes a light and a dark picture; links to .md become .html.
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
    if (m) { out.push(`:::${kinds[m[1]] || 'note'}`); inAlert = true; continue; }
    if (inAlert && line.startsWith('>')) { out.push(line.replace(/^> ?/, '')); continue; }
    if (inAlert) { out.push(':::'); inAlert = false; }
    const q = line.match(/^\{\{#quiz (.+)\}\}$/);
    if (q) { out.push(`<div class="jz-quiz" data-src="${up}quiz/${chapter}.json"></div>`); continue; }
    const d = line.match(/^!\[([^\]]*)\]\(diagrams\/([\w-]+)\.svg\)$/);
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
  if (inAlert) out.push(':::');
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
console.log('content prepared');
