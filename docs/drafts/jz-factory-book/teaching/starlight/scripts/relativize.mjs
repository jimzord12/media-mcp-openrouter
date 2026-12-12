// Rewrites root-absolute URLs ("/_astro/x.js") in the built HTML to relative ones ("../_astro/x.js"),
// so the site works from any folder (a private artifact, a file server, a sub-path).
import fs from 'node:fs';
import path from 'node:path';

const DIST = path.resolve('dist');
function walk(dir) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) { walk(full); continue; }
    if (!name.endsWith('.html')) continue;
    const depth = path.relative(DIST, full).split(path.sep).length - 1;
    const up = depth ? '../'.repeat(depth) : './';
    let html = fs.readFileSync(full, 'utf8');
    html = html.replace(/(\s(?:href|src|content)=")\/(?!\/)([^"]*)"/g, (_, a, p) => `${a}${up}${p === '' ? 'index.html' : p}"`);
    html = html.replace(/(import\(|from\s*)"\/((?:_astro|assets)\/[^"]+)"/g, (_, a, p) => `${a}"${up}${p}"`);
    fs.writeFileSync(full, html);
  }
}
walk(DIST);
console.log('relativized');
