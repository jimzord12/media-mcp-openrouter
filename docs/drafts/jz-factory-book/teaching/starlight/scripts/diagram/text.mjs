// Text measurement and the embedded font.
// Labels are measured with the real Inter metrics (opentype.js), so a card is always as wide as its text.
// Each SVG embeds a subset of the same font (only the characters it draws), because an SVG shown
// through <img> cannot load web fonts from outside itself.
import opentype from 'opentype.js';
import subsetFont from 'subset-font';
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const FILES = { 400: 'inter-latin-400-normal.woff', 600: 'inter-latin-600-normal.woff' };
const raw = Object.fromEntries(Object.entries(FILES).map(([w, f]) => [w, fs.readFileSync(path.join(here, 'fonts', f))]));
const fonts = Object.fromEntries(Object.entries(raw).map(([w, buf]) => [w, opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength))]));

export const FAMILY = 'JZ Inter';
export const FONT_STACK = `'${FAMILY}', Inter, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif, 'Apple Color Emoji', 'Segoe UI Emoji', 'Noto Color Emoji'`;

const EMOJI = /\p{Extended_Pictographic}/u;
const weightOf = (w) => (w >= 500 ? 600 : 400);

// Width in px of one line of text, as the browser will draw it.
export function measure(text, size, weight = 400) {
  const font = fonts[weightOf(weight)]; const scale = size / font.unitsPerEm;
  let w = 0, prev = null;
  for (const ch of text) {
    if (ch === '️' || ch === '‍') continue; // emoji variation selector, joiner: no width
    if (EMOJI.test(ch)) { w += size * 1.28; prev = null; continue; } // colour emoji fonts are about 1.25 em wide
    const g = font.charToGlyph(ch);
    if (!g || g.index === 0) { w += size * 0.62; prev = null; continue; } // not in Inter: a fallback font draws it
    if (prev) w += font.getKerningValue(prev, g) * scale;
    w += g.advanceWidth * scale; prev = g;
  }
  return w;
}

// Records the characters an SVG draws in each weight, then builds the @font-face rules for them.
export class FontUse {
  constructor() { this.chars = { 400: new Set(), 600: new Set() }; }
  add(text, weight) { for (const ch of text) if (!EMOJI.test(ch)) this.chars[weightOf(weight)].add(ch); }
  async css() {
    const rules = [];
    for (const w of [400, 600]) {
      const chars = [...this.chars[w]].join(''); if (!chars.trim()) continue;
      const woff2 = await subsetFont(raw[w], chars, { targetFormat: 'woff2' });
      rules.push(`@font-face{font-family:'${FAMILY}';font-weight:${w === 600 ? '500 700' : '300 499'};src:url(data:font/woff2;base64,${woff2.toString('base64')}) format('woff2')}`);
    }
    return rules.join('');
  }
}

// Word wrap to a maximum width, with the lines balanced (no single word left alone on the last line).
export function wrap(text, size, weight, max) {
  const lines = greedy(text, size, weight, max);
  let lo = 20, hi = max, best = lines;
  while (hi - lo > 1) { // the narrowest width that still needs no more lines
    const mid = (lo + hi) / 2, l = greedy(text, size, weight, mid);
    if (l.length <= lines.length && l.every((x) => !x.includes(' ') || measure(x, size, weight) <= mid)) { best = l; hi = mid; } else lo = mid;
  }
  return best;
}
function greedy(text, size, weight, max) {
  const out = [];
  for (const para of text.split('\n')) {
    let line = '';
    for (const word of para.split(' ')) {
      const next = line ? line + ' ' + word : word;
      if (line && measure(next, size, weight) > max) { out.push(line); line = word; } else line = next;
    }
    out.push(line);
  }
  return out;
}
