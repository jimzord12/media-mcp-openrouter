import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';

const base = (process.env.BOOK_BASE || '/').replace(/\/?$/, '/');

export default defineConfig({
  base,
  build: { format: 'file', assets: 'assets' },
  integrations: [
    starlight({
      title: 'The JZ Factory Book (pilot)',
      pagefind: false,
      head: [
        { tag: 'script', attrs: { src: base + 'jz-quiz.js', defer: true } },
        { tag: 'link', attrs: { rel: 'stylesheet', href: base + 'jz-quiz.css' } },
      ],
      sidebar: [
        { label: 'About this pilot', slug: 'index' },
        { label: '2. The entities', items: [{ autogenerate: { directory: '02-entities' } }] },
        { label: 'Entity catalogue (sample cards)', items: [{ autogenerate: { directory: 'catalogue' } }] },
      ],
    }),
  ],
});
