// Colours. The palette files (src/diagrams/_light.d2, _dark.d2) own the class colours:
// each class's stroke is its hue and its font-color is the text drawn in that hue.
// The neutral chrome (cards, edges, label pills, shadows) is set here for each mode.
export const CLASSES = ['trusted', 'untrusted', 'external', 'owner', 'zone', 'node', 'key', 'data', 'file'];

const CHROME = {
  dark: {
    card: ['#262a33', '#1e2128'], cardStroke: '#3d4350', text: '#eef0f4', sub: '#a3abba',
    edge: '#8b94a7', pillBg: '#16181d', pillStroke: '#3d4350', pillText: '#d0d5df', shadow: 'rgba(0,0,0,0.45)',
    halo: '#16181d', zoneFill: 0.08, zoneStroke: 0.55, cardTint: 0.15, numText: '#16181d',
  },
  light: {
    card: ['#ffffff', '#fafbfc'], cardStroke: '#d5d9e0', text: '#1b1e24', sub: '#5a6070',
    edge: '#8a92a3', pillBg: '#ffffff', pillStroke: '#d5d9e0', pillText: '#404653', shadow: 'rgba(30,40,60,0.13)',
    halo: '#ffffff', zoneFill: 0.07, zoneStroke: 0.5, cardTint: 0.11, numText: '#ffffff',
  },
};

// Compiles the palette with one dummy shape per class and reads the resolved colours back.
export async function loadPalette(d2, source, mode) {
  const probe = source + '\n' + CLASSES.map((c) => `probe_${c}: x { class: ${c} }`).join('\n');
  const { diagram } = await d2.compile(probe);
  const hue = {}, hueText = {};
  for (const s of diagram.shapes) { const c = s.id.slice(6); hue[c] = s.stroke; hueText[c] = s.color; }
  return { ...CHROME[mode], hue, hueText };
}

export const rgba = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
