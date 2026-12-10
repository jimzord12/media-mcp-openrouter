// Sequence diagrams (shape: sequence-diagram) in the same style as the graphs:
// actors as cards on top, dashed lifelines, numbered messages with label pills, self-messages as loops.
// Columns are spaced so that every label fits inside the span of its own arrow.
import { measure, wrap } from './text.mjs';
import { CLASSES } from './palette.mjs';
import { Svg, T, card, cardSize, roundedPath, arrow, trimEnd, pill, pillSize } from './svg.mjs';

const kindOf = (s) => (s.classes || []).find((c) => CLASSES.includes(c)) || 'node';
const MAX_LABEL = 140; // labels wrap to this width, so the diagram stays narrow
const LOOP = 30; // how far a self-message loop reaches to the right of its lifeline
const NUM_R = 9; // radius of the message number badge

export async function renderSequence(diagram, palettes) {
  const actors = diagram.shapes.filter((s) => s.sequenceRole === 'actor' || !s.id.includes('.'))
    .map((s) => { const lines = s.label.split('\n'); return { id: s.id, ...cardSize(lines, kindOf(s), s.type, measure), meta: { kind: kindOf(s), type: s.type, lines } }; });
  const col = new Map(actors.map((a, i) => [a.id, i]));
  const msgs = diagram.connections.filter((c) => !c.sequenceRole || c.sequenceRole === 'message').map((c, i) => {
    const lines = wrap(c.label || '', T.edge, 400, MAX_LABEL);
    return { c, n: i + 1, a: col.get(c.src), b: col.get(c.dst), lines, ...pillSize(lines, measure) };
  });

  // Gaps between neighbouring lifelines: room for the cards, then for every label within its span.
  const gaps = actors.slice(1).map((a, i) => actors[i].width / 2 + a.width / 2 + 16);
  let rightExtra = 0;
  const need = (m) => m.width + 2 * NUM_R + 24; // badge, pill, and a little air
  for (const m of [...msgs].sort((x, y) => Math.abs(x.a - x.b) - Math.abs(y.a - y.b))) {
    if (m.a === m.b) { // the loop and its label sit right of the lifeline
      const w = LOOP + 10 + m.width + 12;
      if (m.a < gaps.length) gaps[m.a] = Math.max(gaps[m.a], w); else rightExtra = Math.max(rightExtra, w);
      continue;
    }
    const [lo, hi] = [Math.min(m.a, m.b), Math.max(m.a, m.b)];
    const have = gaps.slice(lo, hi).reduce((s, g) => s + g, 0);
    if (have < need(m)) for (let k = lo; k < hi; k++) gaps[k] += (need(m) - have) / (hi - lo);
  }
  const margin = 14;
  let x = margin + actors[0].width / 2; const xs = [x];
  gaps.forEach((g) => { x += g; xs.push(x); });
  const width = Math.max(x + actors[actors.length - 1].width / 2, x + rightExtra) + margin;
  const cardH = Math.max(...actors.map((a) => a.height));
  actors.forEach((a, i) => { a.x = xs[i] - a.width / 2; a.y = margin + (cardH - a.height); });

  // Rows, top to bottom.
  let y = margin + cardH + 22;
  for (const m of msgs) {
    if (m.a === m.b) {
      const h = Math.max(28, m.height + 6);
      m.y0 = y; m.y1 = y + h; m.py = y + (h - m.height) / 2; m.px = xs[m.a] + LOOP + 10; y = m.y1 + 22;
    } else {
      m.py = y; m.y0 = y + m.height + 7; y = m.y0 + 24;
      const mid = (xs[m.a] + xs[m.b]) / 2 + (m.a < m.b ? NUM_R : -NUM_R);
      m.px = mid - m.width / 2;
    }
  }
  const height = y + margin - 6;

  const out = {};
  for (const [mode, P] of Object.entries(palettes)) {
    const svg = new Svg(P);
    xs.forEach((cx) => svg.push(`<path d="M${cx},${margin + cardH} V${height - margin}" stroke="${P.edge}" stroke-opacity="0.55" stroke-width="1.4" stroke-dasharray="4 5" stroke-linecap="round"/>`,
      `<circle cx="${cx}" cy="${height - margin}" r="3" fill="${P.edge}" fill-opacity="0.7"/>`));
    for (const m of msgs) {
      const x0 = xs[m.a], dash = m.c.strokeDash ? ' stroke-dasharray="5 4"' : '';
      let pts;
      if (m.a === m.b) pts = [{ x: x0, y: m.y0 }, { x: x0 + LOOP, y: m.y0 }, { x: x0 + LOOP, y: m.y1 }, { x: x0 + 2, y: m.y1 }];
      else { const x1 = xs[m.b] + (m.b > m.a ? -2 : 2); pts = [{ x: x0, y: m.y0 }, { x: x1, y: m.y0 }]; }
      svg.push(`<path d="${roundedPath(trimEnd(pts, 6), 10)}" fill="none" stroke="${P.edge}" stroke-width="1.6"${dash} stroke-linecap="round"/>`);
      if (m.c.dstArrow !== 'none') svg.push(arrow(pts[pts.length - 2], pts[pts.length - 1], P.edge));
      // The number badge sits on the lifeline where the message starts.
      svg.push(`<circle cx="${x0}" cy="${m.y0}" r="${NUM_R}" fill="${P.edge}"/>`);
      svg.push(svg.text(x0, m.y0 + T.num * 0.36, String(m.n), { size: T.num, weight: 600, fill: P.numText, anchor: 'middle' }));
      if (m.lines.join('')) svg.push(pill(svg, m.px, m.py, m.width, m.height, m.lines));
    }
    for (const a of actors) svg.push(card(svg, a));
    out[mode] = await svg.finish(width, height);
  }
  return { ...out, width, height };
}
