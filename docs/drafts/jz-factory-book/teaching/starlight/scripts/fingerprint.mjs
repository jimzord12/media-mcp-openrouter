// After the build: the site loads our script and style under content-hashed names (see astro.config.mjs).
// Copy them to those names and drop the unhashed copies.
import fs from 'node:fs';
import crypto from 'node:crypto';
for (const ext of ['js', 'css']) {
  const src = `public/jz-quiz.${ext}`;
  const hash = crypto.createHash('sha256').update(fs.readFileSync(src)).digest('hex').slice(0, 10);
  fs.copyFileSync(src, `dist/jz-quiz.${hash}.${ext}`);
  fs.rmSync(`dist/jz-quiz.${ext}`, { force: true });
  console.log(`dist/jz-quiz.${hash}.${ext}`);
}
