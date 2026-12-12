// Renders each src/diagrams/*.d2 twice, with the light and the dark palette, into public/diagrams/<name>.<mode>.svg.
// D2 (@terrastruct/d2) only parses: compile() gives shapes, classes, labels and connections.
// Box-and-arrow diagrams are laid out by elkjs (diagram/graph.mjs); sequence diagrams by our own
// drawer (diagram/sequence.mjs). Both draw in the same style, with text measured from the embedded font.
import { D2 } from '@terrastruct/d2';
import fs from 'node:fs'; import path from 'node:path';
import { loadPalette } from './diagram/palette.mjs';
import { renderGraph } from './diagram/graph.mjs';
import { renderSequence } from './diagram/sequence.mjs';

const [dir, out] = [path.resolve('../src/diagrams'), path.resolve('public/diagrams')];
fs.mkdirSync(out, { recursive: true });
const d2 = new D2();
const read = (f) => fs.readFileSync(path.join(dir, f), 'utf8');
const palettes = { light: await loadPalette(d2, read('_light.d2'), 'light'), dark: await loadPalette(d2, read('_dark.d2'), 'dark') };

for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.d2') && !f.startsWith('_'))) {
  const name = f.slice(0, -3); const src = read(f);
  // The dark palette file supplies the classes' shapes here; colours come from both palettes above.
  const compiled = await d2.compile(read('_dark.d2') + '\n' + src);
  const sequence = /^shape:\s*sequence-diagram\s*$/m.test(src);
  const direction = { down: 'DOWN', right: 'RIGHT', up: 'UP', left: 'LEFT' }[(src.match(/^direction:\s*(\w+)/m) || [])[1]] || 'DOWN';
  const r = sequence ? await renderSequence(compiled.diagram, palettes) : await renderGraph(compiled, direction, palettes);
  for (const mode of ['light', 'dark']) fs.writeFileSync(path.join(out, `${name}.${mode}.svg`), r[mode]);
  console.log('rendered', f, Math.round(r.width), 'x', Math.round(r.height));
}
await d2.dispose();
