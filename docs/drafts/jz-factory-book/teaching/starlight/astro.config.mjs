import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import fs from 'node:fs';
import crypto from 'node:crypto';

// Our script and style go out under a name that changes with their content, so a reader's
// browser or app never keeps running an old copy (public/jz-quiz.js is copied there by scripts/fingerprint.mjs).
const hashOf = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex').slice(0, 10);
const JS = `jz-quiz.${hashOf('public/jz-quiz.js')}.js`;
const CSS = `jz-quiz.${hashOf('public/jz-quiz.css')}.css`;

const base = (process.env.BOOK_BASE || '/').replace(/\/?$/, '/');

export default defineConfig({
  base,
  build: { format: 'file', assets: 'assets' },
  integrations: [
    starlight({
      tableOfContents: { minHeadingLevel: 2, maxHeadingLevel: 2 },
      title: 'The JZ Factory Book',
      pagefind: false,
      head: [
        { tag: 'script', attrs: { src: base + JS, defer: true } },
        { tag: 'link', attrs: { rel: 'stylesheet', href: base + CSS } },
      ],
      sidebar: [
        { label: 'About this book', slug: 'index' },
        { label: '1. The concepts', items: [{ autogenerate: { directory: '01-concepts' } }] },
        { label: '2. The components', items: [{ autogenerate: { directory: '02-components' } }] },
        { label: '3. How the components talk', items: [{ autogenerate: { directory: '03-talk' } }] },
        { label: '4. The key flows', items: [{ autogenerate: { directory: '04-flows' } }] },
        { label: 'Interface catalogue', items: [{ autogenerate: { directory: 'interfaces' } }] },
        { label: 'Component catalogue (sample cards)', items: [{ autogenerate: { directory: 'catalogue' } }] },
      ],
    }),
  ],
});
