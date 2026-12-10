import { D2 } from '@terrastruct/d2';
import fs from 'node:fs'; import path from 'node:path';
// Renders each src/diagrams/*.d2 twice, with the light and the dark palette, into public/diagrams/.
const [dir, out] = [path.resolve("../src/diagrams"), path.resolve("public/diagrams")];
fs.mkdirSync(out, { recursive: true });
const d2 = new D2();
for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.d2') && !f.startsWith('_'))) {
  for (const mode of ['light', 'dark']) {
    const src = fs.readFileSync(path.join(dir, `_${mode}.d2`), 'utf8') + '\n' + fs.readFileSync(path.join(dir, f), 'utf8');
    const svg = await d2.renderSVG(src, { layout: 'dagre', pad: 16, noXMLTag: true, themeID: mode === 'dark' ? 200 : 0 });
    fs.writeFileSync(path.join(out, f.replace('.d2', `.${mode}.svg`)), svg);
  }
  console.log('rendered', f);
}
await d2.dispose();
