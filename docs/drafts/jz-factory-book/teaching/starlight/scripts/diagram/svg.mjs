// Small SVG drawing helpers shared by the graph and the sequence drawers.
import { FONT_STACK, FontUse } from './text.mjs';
import { rgba } from './palette.mjs';

export const T = { title: 15.5, sub: 13, zone: 15, zoneSub: 12.5, edge: 12.5, num: 11.5 };
export const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const r1 = (n) => Math.round(n * 10) / 10;

export class Svg {
  constructor(P) { this.P = P; this.parts = []; this.fonts = new FontUse(); }
  push(...s) { this.parts.push(...s); }
  text(x, y, str, { size, weight = 400, fill, anchor = 'start', halo = false }) {
    this.fonts.add(str, weight);
    const h = halo ? ` stroke="${this.P.halo}" stroke-width="5" stroke-opacity="0.85" paint-order="stroke" stroke-linejoin="round"` : '';
    const a = anchor === 'start' ? '' : ` text-anchor="${anchor}"`;
    return `<text x="${r1(x)}" y="${r1(y)}"${a} font-size="${size}"${weight !== 400 ? ` font-weight="${weight}"` : ''} fill="${fill}"${h}>${esc(str)}</text>`;
  }
  async finish(width, height, title) {
    const P = this.P; const W = Math.ceil(width), H = Math.ceil(height);
    const defs = `<defs><style>${await this.fonts.css()}</style>`
      + `<filter id="sh" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="3" stdDeviation="5" flood-color="${P.shadow}"/></filter>`
      + `<filter id="glow" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="0" stdDeviation="6" flood-color="${rgba(P.hue.key, 0.5)}"/></filter>`
      + `<linearGradient id="card" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.card[0]}"/><stop offset="1" stop-color="${P.card[1]}"/></linearGradient></defs>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="${esc(FONT_STACK).replace(/"/g, '&quot;')}">`
      + (title ? `<title>${esc(title)}</title>` : '') + defs + '\n' + this.parts.join('\n') + '\n</svg>\n';
  }
}

// Orthogonal polyline with rounded corners.
export function roundedPath(pts, r = 12) {
  let d = `M${r1(pts[0].x)},${r1(pts[0].y)}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]];
    const l1 = Math.hypot(b.x - a.x, b.y - a.y), l2 = Math.hypot(c.x - b.x, c.y - b.y);
    if (!l1 || !l2) continue;
    const k = Math.min(r, l1 / 2, l2 / 2);
    const p = { x: b.x - ((b.x - a.x) / l1) * k, y: b.y - ((b.y - a.y) / l1) * k }, q = { x: b.x + ((c.x - b.x) / l2) * k, y: b.y + ((c.y - b.y) / l2) * k };
    d += ` L${r1(p.x)},${r1(p.y)} Q${r1(b.x)},${r1(b.y)} ${r1(q.x)},${r1(q.y)}`;
  }
  const z = pts[pts.length - 1]; return d + ` L${r1(z.x)},${r1(z.y)}`;
}

// A small rounded, filled arrowhead whose tip is at `to`.
export function arrow(from, to, color) {
  const ang = Math.atan2(to.y - from.y, to.x - from.x), L = 10, W = 5.5;
  const bx = to.x - Math.cos(ang) * L, by = to.y - Math.sin(ang) * L, nx = -Math.sin(ang) * W, ny = Math.cos(ang) * W;
  return `<path d="M${r1(to.x)},${r1(to.y)} L${r1(bx + nx)},${r1(by + ny)} Q${r1(to.x - Math.cos(ang) * L * 0.7)},${r1(to.y - Math.sin(ang) * L * 0.7)} ${r1(bx - nx)},${r1(by - ny)} Z" fill="${color}" stroke="${color}" stroke-width="1" stroke-linejoin="round"/>`;
}

// Pulls the end of a path back by `by` px along its last segment, so the stroke stops under the arrowhead.
export function trimEnd(pts, by) {
  const n = pts.length, a = pts[n - 2], b = pts[n - 1], l = Math.hypot(b.x - a.x, b.y - a.y);
  if (l <= by) return pts;
  return [...pts.slice(0, n - 1), { x: b.x - ((b.x - a.x) / l) * by, y: b.y - ((b.y - a.y) / l) * by }];
}

// A label pill: rounded rectangle with one or more centred lines.
export function pill(svg, x, y, w, h, lines) {
  const P = svg.P;
  const out = [`<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" rx="${Math.min(10, h / 2)}" fill="${P.pillBg}" stroke="${P.pillStroke}"/>`];
  lines.forEach((t, i) => out.push(svg.text(x + w / 2, y + 4.5 + T.edge * (1.0 + i * 1.35), t, { size: T.edge, fill: P.pillText, anchor: 'middle' })));
  return out.join('');
}
export const pillSize = (lines, measure) => ({ width: Math.max(...lines.map((l) => measure(l, T.edge))) + 18, height: lines.length * T.edge * 1.35 + 9 });

// A card: the shape of a node, drawn by its class and its D2 shape.
export function card(svg, n) {
  const P = svg.P; const { kind, type, lines } = n.meta; const { x, y, width: w, height: h } = n;
  const out = [];
  const key = kind === 'key'; const tinted = ['trusted', 'untrusted', 'external'].includes(kind);
  const hue = P.hue[kind];
  const stroke = key ? P.hue.key : tinted ? rgba(hue, 0.85) : P.cardStroke;
  const fill = tinted ? rgba(hue, P.cardTint) : 'url(#card)';
  const filt = key ? 'url(#glow)' : 'url(#sh)'; const sw = key ? 2 : tinted ? 1.5 : 1;
  if (type === 'cylinder') {
    const ry = 7;
    out.push(`<g filter="${filt}"><path d="M${x},${y + ry} A${w / 2},${ry} 0 0 1 ${x + w},${y + ry} V${y + h - ry} A${w / 2},${ry} 0 0 1 ${x},${y + h - ry} Z" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/></g>`
      + `<path d="M${x},${y + ry} A${w / 2},${ry} 0 0 0 ${x + w},${y + ry}" fill="none" stroke="${stroke}" stroke-width="${sw}"/>`);
  } else if (type === 'person') {
    out.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${Math.min(h / 2, 26)}" fill="${rgba(P.hue.owner, 0.16)}" stroke="${rgba(P.hue.owner, 0.9)}" stroke-width="1.5" filter="url(#sh)"/>`);
    const cx = x + 24, cy = y + h / 2;
    out.push(`<circle cx="${cx}" cy="${cy - 5}" r="5" fill="${P.hue.owner}"/><path d="M${cx - 9},${cy + 10} a9,8 0 0 1 18,0 Z" fill="${P.hue.owner}"/>`);
  } else if (type === 'page') {
    const f = 14; // a sheet with a folded top-right corner
    out.push(`<path d="M${x + 12},${y} H${x + w - f} L${x + w},${y + f} V${y + h - 12} Q${x + w},${y + h} ${x + w - 12},${y + h} H${x + 12} Q${x},${y + h} ${x},${y + h - 12} V${y + 12} Q${x},${y} ${x + 12},${y} Z" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" filter="${filt}"/>`
      + `<path d="M${x + w - f},${y} V${y + f - 4} Q${x + w - f},${y + f} ${x + w - f + 4},${y + f} H${x + w}" fill="none" stroke="${stroke}" stroke-width="${sw}"/>`);
  } else {
    out.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" filter="${filt}"/>`);
  }
  const shift = type === 'person' ? 16 : 0; const cx = x + w / 2 + shift;
  const blockH = T.title * 1.2 + (lines.length - 1) * T.sub * 1.45;
  let ty = y + h / 2 - blockH / 2 + T.title * 0.95 + (type === 'cylinder' ? 4 : 0);
  const titleFill = type === 'person' ? P.hueText.owner : key ? P.hueText.key : tinted ? P.hueText[kind] : P.text;
  lines.forEach((l, i) => {
    const ex = i && /^(Example|e\.g\.)\b/.test(l); // an example line stands out from the description
    out.push(svg.text(cx, ty, l, { size: i ? T.sub : T.title, weight: i ? (ex ? 500 : 400) : 600, fill: i ? (ex ? P.hueText.key : P.sub) : titleFill, anchor: 'middle' }));
    ty += i ? T.sub * 1.45 : T.sub * 1.55;
  });
  return out.join('');
}

// Card size for its lines of text.
export function cardSize(lines, kind, type, measure) {
  const textW = Math.max(...lines.map((l, i) => measure(l, i ? T.sub : T.title, i ? 400 : 600)));
  const extra = type === 'person' ? 34 : type === 'page' ? 8 : 0;
  const w = Math.max(type === 'person' ? 140 : 100, textW + 36 + extra);
  const h = Math.max(50, 24 + T.title * 1.2 + (lines.length - 1) * T.sub * 1.45 + (type === 'cylinder' ? 12 : 0));
  return { width: Math.ceil(w), height: Math.ceil(h) };
}
