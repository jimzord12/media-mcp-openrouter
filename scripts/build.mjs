import { mkdir, readFile, copyFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';

// Bundle the two checked-in fixtures into the single-file Worker.
const packed = {};
for (const name of ['reference.png', 'sample.mp4']) {
  const bytes = await readFile('fixtures/' + name);
  packed[name] = { base64: bytes.toString('base64'), sha256: createHash('sha256').update(bytes).digest('hex') };
}
const player = await readFile('src/player.html', 'utf8');
const source = await readFile('src/worker.js', 'utf8');
await mkdir('dist/server', { recursive: true });
await mkdir('dist/.openai', { recursive: true });
await build({
  stdin: {
    contents: 'const fixtures = ' + JSON.stringify(packed) + ';\nconst player = ' + JSON.stringify(player) + ';\n' + source,
    resolveDir: 'src',
    sourcefile: 'worker.js'
  },
  bundle: true,
  format: 'esm',
  outfile: 'dist/server/index.js'
});
await copyFile('.openai/hosting.json', 'dist/.openai/hosting.json');
