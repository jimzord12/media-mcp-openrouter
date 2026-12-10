// Copies the shared Markdown source (../src) into Starlight's content folder.
// Converts what differs between the tools: the H1 becomes the title, GitHub alerts become
// Starlight asides, {{#quiz x.toml}} becomes a quiz placeholder, and each quiz TOML becomes JSON.
import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'smol-toml';

const SRC = path.resolve('../src');
const OUT = path.resolve('src/content/docs');
fs.rmSync(OUT, { recursive: true, force: true });

const kinds = { NOTE: 'note', TIP: 'tip', WARNING: 'caution', CAUTION: 'danger', IMPORTANT: 'note' };

function convert(md, rel) {
  const lines = md.split('\n');
  const h1 = lines.findIndex((l) => l.startsWith('# '));
  const title = lines[h1].slice(2).trim();
  lines.splice(h1, 1);
  const out = [];
  let inAlert = false;
  let inMermaid = false;
  const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  for (const line of lines) {
    if (line.trim() === '```mermaid') { out.push('<pre class="mermaid">'); inMermaid = true; continue; }
    if (inMermaid && line.trim() === '```') { out.push('</pre>'); inMermaid = false; continue; }
    if (inMermaid) { out.push(esc(line)); continue; }
    const m = line.match(/^> \[!(\w+)\]\s*$/);
    if (m) { out.push(`:::${kinds[m[1]] || 'note'}`); inAlert = true; continue; }
    if (inAlert && (line.startsWith('>'))) { out.push(line.replace(/^> ?/, '')); continue; }
    if (inAlert) { out.push(':::'); inAlert = false; }
    const q = line.match(/^\{\{#quiz (.+)\}\}$/);
    if (q) { out.push(`<div class="jz-quiz" data-src="${q[1].replace(/\.toml$/, '.json')}"></div>`); continue; }
    out.push(line);
  }
  if (inAlert) out.push(':::');
  // Links between source pages: foo.md -> foo/ (Starlight's routes).
  const body = out.join('\n').replace(/\]\((\.\.\/)?([\w/-]+)\.md(#[\w-]+)?\)/g, (_, up, p, h) => `](${up ? '../' : ''}${p === 'README' ? 'index.html' : p + '.html'}${h || ''})`);
  return `---\ntitle: ${JSON.stringify(title)}\n---\n${body}`;
}

function walk(dir) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    const rel = path.relative(SRC, full);
    if (fs.statSync(full).isDirectory()) { walk(full); continue; }
    if (name === 'SUMMARY.md') continue;
    if (name.endsWith('.md')) {
      const target = path.join(OUT, rel === 'README.md' ? 'index.md' : rel);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, convert(fs.readFileSync(full, 'utf8'), rel));
    } else if (name.endsWith('.quiz.toml')) {
      const json = JSON.stringify(parse(fs.readFileSync(full, 'utf8')));
      fs.writeFileSync(path.join('public', name.replace(/\.toml$/, '.json')), json);
    }
  }
}
walk(SRC);
fs.copyFileSync('node_modules/mermaid/dist/mermaid.min.js', 'public/mermaid.min.js');
console.log('content prepared');
