// Box-and-arrow diagrams: D2 shapes and connections, laid out by elkjs, drawn as cards and zones.
//
// Layout hints the sources may use (all plain D2):
//   - `direction: right` (or down) inside a zone that no outside edge enters lays that zone out on its own,
//     in its own direction;
//   - `grid-columns: n` on a zone whose children no edge touches stacks them in n columns;
//     such a zone with no hint is stacked in one column, which keeps the page narrow on a phone;
//   - an edge with `style.opacity: 0` steers the layout and is not drawn.
import ELK from 'elkjs/lib/elk.bundled.js';
import { CLASSES, rgba } from './palette.mjs';
import { measure } from './text.mjs';
import { Svg, T, card, cardSize, roundedPath, arrow, trimEnd, pill, pillSize } from './svg.mjs';

const elk = new ELK();
const kindOf = (s) => (s.classes || []).find((c) => CLASSES.includes(c)) || 'node';
const parentOf = (id) => (id.includes('.') ? id.slice(0, id.lastIndexOf('.')) : '');
const within = (id, zone) => id.startsWith(zone + '.');
const DIRS = { down: 'DOWN', right: 'RIGHT', up: 'UP', left: 'LEFT' };

const PAD = 18; // inside a zone, around its contents
const GAP = 16; // between stacked cards

// Per-shape D2 attributes that diagram.shapes leaves out (a zone's own direction, grid-columns),
// matched to the shapes by their position and size in D2's own layout.
function attributesOf(compiled) {
  const key = (x, y, w, h) => `${Math.round(x)},${Math.round(y)},${Math.round(w)},${Math.round(h)}`;
  const byBox = new Map((compiled.graph?.objects || []).map((o) => [key(o.box.TopLeft.x, o.box.TopLeft.y, o.box.Width, o.box.Height), o.attributes || {}]));
  return (s) => byBox.get(key(s.pos.x, s.pos.y, s.width, s.height)) || {};
}

function build(compiled, direction) {
  const { diagram } = compiled; const attrs = attributesOf(compiled);
  const byId = new Map(diagram.shapes.map((s) => [s.id, s]));
  const kids = new Map();
  for (const s of diagram.shapes) { const p = parentOf(s.id); if (!kids.has(p)) kids.set(p, []); kids.get(p).push(s.id); }
  const conns = diagram.connections;
  const leaf = (id) => {
    const s = byId.get(id); const kind = kindOf(s); const lines = s.label.split('\n');
    return { id, ...cardSize(lines, kind, s.type, measure), meta: { kind, type: s.type, lines } };
  };
  const nodes = new Map();
  const elkNode = (id) => {
    const s = byId.get(id); const ch = kids.get(id); const kind = kindOf(s);
    if (!ch) { const n = leaf(id); nodes.set(id, n); return n; }
    // A zone: a title, and a muted subtitle after the first " · " or line break.
    const [title, ...rest] = s.label.replace(/\n/g, ' · ').split(' · '); const sub = rest.join(' · ');
    const hw = Math.ceil(Math.max(measure(title, T.zone, 600), sub ? measure(sub, T.zoneSub) : 0)) + 32;
    const top = sub ? 60 : 44;
    const meta = { kind, zone: true, title, sub, top, hw };
    const a = attrs(s); const ownDir = DIRS[a.direction?.value]; const cols = parseInt(a.gridColumns?.value, 10);
    const touched = conns.some((c) => within(c.src, id) || within(c.dst, id));
    const crossing = conns.some((c) => within(c.src, id) !== within(c.dst, id) && (within(c.src, id) || within(c.dst, id)));
    const allLeaves = ch.every((k) => !kids.has(k));
    if (allLeaves && !touched && (cols || ch.length > 1)) { // stacked cards, placed here rather than by ELK
      const items = ch.map(leaf); const n = cols || 1; const colW = []; const rowH = [];
      items.forEach((it, i) => { const c = i % n, r = Math.floor(i / n); colW[c] = Math.max(colW[c] || 0, it.width); rowH[r] = Math.max(rowH[r] || 0, it.height); });
      if (n === 1) items.forEach((it) => { it.width = colW[0]; }); // one column: cards share a width
      let w = colW.reduce((s, v) => s + v, 0) + GAP * (n - 1) + 2 * PAD; const shift = Math.max(0, hw - w) / 2; w = Math.max(w, hw);
      items.forEach((it, i) => {
        const c = i % n, r = Math.floor(i / n);
        it.dx = shift + PAD + colW.slice(0, c).reduce((s, v) => s + v + GAP, 0) + (colW[c] - it.width) / 2;
        it.dy = top + rowH.slice(0, r).reduce((s, v) => s + v + GAP, 0);
        nodes.set(it.id, it);
      });
      return { id, width: w, height: top + rowH.reduce((s, v) => s + v + GAP, 0) - GAP + PAD, meta: { ...meta, packed: items } };
    }
    // When edges from outside come down into a zone, its title becomes a node of its own, above the
    // zone's contents, so that ELK routes those edges beside the title instead of through it.
    const titled = crossing && direction === 'DOWN';
    const opts = { 'elk.padding': `[top=${titled ? 10 : top},left=${PAD},bottom=${PAD},right=${PAD}]`, 'elk.nodeSize.minimum': `(${hw}, 60)`, 'elk.nodeSize.constraints': 'MINIMUM_SIZE' };
    if (ownDir && !crossing) Object.assign(opts, { 'elk.hierarchyHandling': 'SEPARATE_CHILDREN', 'elk.direction': ownDir, 'elk.layered.considerModelOrder.strategy': 'NODES_AND_EDGES', 'elk.layered.crossingMinimization.forceNodeModelOrder': 'true' });
    const n = { id, meta, layoutOptions: opts, children: ch.map(elkNode), edges: [] };
    if (titled) {
      const hid = id + '.__title'; n.children.unshift({ id: hid, width: hw - 24, height: top - 34, meta: { title: true } });
      for (const k of ch) n.edges.push({ id: `${hid}>${k}`, sources: [hid], targets: [k], meta: { c: { opacity: 0 } } });
      meta.titleNode = hid;
    }
    nodes.set(id, n); return n;
  };
  const root = { id: 'root', layoutOptions: { 'elk.direction': direction }, children: kids.get('').map(elkNode), edges: [] };
  nodes.set('', root);
  // A card that many edges reach on one side is made long enough on that side for their arrowheads.
  for (const [id, n] of nodes) {
    if (n.meta?.zone || !n.meta) continue;
    const ins = conns.filter((c) => c.dst === id && c.opacity !== 0).length, outs = conns.filter((c) => c.src === id && c.opacity !== 0).length;
    const need = Math.max(ins, outs) * 18 + 12;
    if (direction === 'RIGHT' || direction === 'LEFT') n.height = Math.max(n.height, need); else n.width = Math.max(n.width, need);
  }
  const back = backEdges(diagram.shapes.map((s) => s.id), conns);
  conns.forEach((c, i) => {
    const lines = c.label ? c.label.split('\n') : null;
    const rev = back.has(c); // given to ELK the other way round, drawn the right way round
    const e = { id: 'e' + i, sources: [rev ? c.dst : c.src], targets: [rev ? c.src : c.dst], meta: { c, lines, rev } };
    if (lines) e.labels = [{ id: 'l' + i, text: c.label, ...pillSize(lines, measure) }];
    // Each edge lives in the innermost zone that holds both of its ends (a zone laid out on its own needs that).
    let home = parentOf(c.src);
    while (home && !within(c.dst, home)) home = parentOf(home);
    nodes.get(home).edges.push(e);
  });
  return root;
}

// Cycles are broken in the order of the source: a depth-first walk from the shapes in the order they
// are written marks each edge that closes a loop, so a story told top to bottom is drawn top to bottom.
// (ELK's own MODEL_ORDER cycle breaking fails on nested graphs.)
function backEdges(order, conns) {
  const out = new Map(order.map((id) => [id, []])); for (const c of conns) if (c.src !== c.dst) out.get(c.src).push(c);
  const state = new Map(); const back = new Set();
  const visit = (id) => {
    state.set(id, 1);
    for (const c of out.get(id)) { const s = state.get(c.dst); if (s === 1) back.add(c); else if (!s) visit(c.dst); }
    state.set(id, 2);
  };
  for (const id of order) if (!state.get(id)) visit(id);
  return back;
}

const OPTS = {
  'elk.algorithm': 'layered', 'elk.hierarchyHandling': 'INCLUDE_CHILDREN',
  'elk.edgeRouting': 'ORTHOGONAL', 'elk.layered.spacing.nodeNodeBetweenLayers': '40', 'elk.spacing.nodeNode': '22',
  'elk.layered.spacing.edgeNodeBetweenLayers': '18', 'elk.spacing.edgeNode': '16', 'elk.spacing.edgeEdge': '12', 'elk.spacing.edgeLabel': '4',
  'elk.edgeLabels.inline': 'true', 'elk.layered.edgeLabels.centerLabelPlacementStrategy': 'MEDIAN_LAYER',
  'elk.layered.nodePlacement.strategy': 'NETWORK_SIMPLEX',
  'elk.padding': '[top=10,left=10,bottom=10,right=10]',
  'elk.json.edgeCoords': 'ROOT', 'elk.json.shapeCoords': 'ROOT', 'elk.layered.mergeEdges': 'false',
};

// After layout: put stacked cards in place, and collect every node, zone and edge.
function collect(n, out = { boxes: [], edges: [] }) {
  out.edges.push(...(n.edges || []));
  if (n.meta?.packed) n.children = n.meta.packed.map((it) => ({ ...it, x: n.x + it.dx, y: n.y + it.dy }));
  for (const c of n.children || []) { out.boxes.push(c); collect(c, out); }
  return out;
}

const pointsOf = (e) => (e.sections || []).flatMap((s) => [s.startPoint, ...(s.bendPoints || []), s.endPoint]);

// ELK keeps room under a zone for edges that might leave it; trim each zone to what it holds.
function trimZones(boxes, edges) {
  const zones = boxes.filter((b) => b.meta.zone && !b.meta.packed).reverse(); // innermost first
  for (const z of zones) {
    const bottom = Math.max(...z.children.map((c) => c.y + c.height)) + PAD;
    if (bottom >= z.y + z.height - 1) continue;
    const ends = edges.filter((e) => e.sources[0] === z.id || e.targets[0] === z.id).flatMap((e) => pointsOf(e));
    const inside = edges.flatMap(pointsOf).filter((p) => p.x > z.x && p.x < z.x + z.width && p.y > bottom - PAD && p.y < z.y + z.height);
    if (ends.some((p) => p.y > bottom - PAD && p.y <= z.y + z.height + 1) || inside.length) continue;
    z.height = bottom - z.y;
  }
}

// ELK sometimes leaves a small sideways jog in an edge (ports a few px apart). Remove it by sliding the
// shorter end along the side of its card, when the card is wide enough; a label on that run moves too.
function straighten(boxes, edges) {
  const byId = new Map(boxes.map((b) => [b.id, b]));
  const segsOf = (e) => (e.sections || []).flatMap((s) => { const p = [s.startPoint, ...(s.bendPoints || []), s.endPoint]; return p.slice(1).map((q, i) => [p[i], q]); });
  const hit = (r, q, m = 4) => r.x < q.x + q.width + m && q.x < r.x + r.width + m && r.y < q.y + q.height + m && q.y < r.y + r.height + m;
  const segBox = ([p, q]) => ({ x: Math.min(p.x, q.x), y: Math.min(p.y, q.y), width: Math.abs(p.x - q.x), height: Math.abs(p.y - q.y) });
  for (const e of edges) {
    const s = e.sections?.[0]; if (!s || e.sections.length > 1 || (s.bendPoints || []).length !== 2) continue;
    const [a, b, c, d] = [s.startPoint, ...s.bendPoints, s.endPoint];
    const vertical = a.x === b.x && c.x === d.x && b.y === c.y, horizontal = a.y === b.y && c.y === d.y && b.x === c.x;
    if (!vertical && !horizontal) continue;
    const k = vertical ? 'x' : 'y', size = vertical ? 'width' : 'height';
    const jog = d[k] - a[k]; if (!jog || Math.abs(jog) > 40) continue;
    const fits = (box, v) => box && v >= box[k] + 10 && v <= box[k] + box[size] - 10;
    let v;
    if (fits(byId.get(e.sources[0]), d[k])) v = d[k]; else if (fits(byId.get(e.targets[0]), a[k])) v = a[k]; else continue;
    const line = [{ ...a, [k]: v }, { ...d, [k]: v }];
    const labels = (e.labels || []).map((l) => ({ ...l, [k]: v - l[size] / 2 }));
    // Keep the jog when the straight line would run along another edge or into another label.
    const others = edges.filter((o) => o !== e && o.meta.c.opacity !== 0);
    const lineBox = segBox(line);
    const clash = others.some((o) => segsOf(o).some((sg) => hit(lineBox, segBox(sg), 3)
      && (vertical ? sg[0].x === sg[1].x : sg[0].y === sg[1].y)) // parallel and too close
      || (o.labels || []).some((ol) => hit(lineBox, ol) || labels.some((l) => hit(l, ol))));
    if (clash) continue;
    s.startPoint = line[0]; s.endPoint = line[1]; s.bendPoints = [];
    (e.labels || []).forEach((l, i) => { l[k] = labels[i][k]; });
  }
}

// In a left-to-right diagram, cards stacked in one column of a zone share a width (they keep their right
// side, where their edges leave), unless an edge comes into one of them from the left.
function evenColumns(boxes, edges, direction) {
  if (direction !== 'RIGHT') return;
  const targets = new Set(edges.flatMap((e) => (e.meta.c.opacity === 0 ? [] : e.targets)));
  const groups = new Map();
  for (const b of boxes) {
    if (b.meta.zone || b.meta.title) continue;
    const k = parentOf(b.id) + '|' + Math.round(b.x + b.width); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(b);
  }
  for (const g of groups.values()) {
    if (g.length < 2 || g.some((b) => targets.has(b.id))) continue;
    const w = Math.max(...g.map((b) => b.width)); for (const b of g) { b.x += b.width - w; b.width = w; }
  }
}

// In a top-to-bottom diagram, ELK may leave a zone's contents off to one side. Slide them to the middle,
// unless an edge joins something inside to something outside (moving one end would bend that edge).
function centerZones(boxes, edges, direction) {
  if (direction !== 'DOWN') return;
  const zones = boxes.filter((b) => b.meta.zone).reverse(); // innermost first
  for (const z of zones) {
    const inZ = (id) => within(id, z.id);
    if (edges.some((e) => inZ(e.sources[0]) !== inZ(e.targets[0]) && (inZ(e.sources[0]) || inZ(e.targets[0])))) continue;
    const kids = z.children.filter((c) => c.id !== z.meta.titleNode);
    if (!kids.length) continue;
    const x0 = Math.min(...kids.map((c) => c.x)), x1 = Math.max(...kids.map((c) => c.x + c.width));
    const dx = Math.round(z.x + z.width / 2 - (x0 + x1) / 2);
    if (Math.abs(dx) < 2) continue;
    for (const b of boxes) if (inZ(b.id) && b.id !== z.meta.titleNode) b.x += dx;
    for (const e of edges) if (inZ(e.sources[0]) && inZ(e.targets[0])) {
      for (const p of pointsOf(e)) p.x += dx;
      for (const l of e.labels || []) l.x += dx;
    }
  }
}

// Where a zone's title goes: left, or right if an edge crosses the left spot; `backed` if both are crossed.
function placeHeader(z, edges) {
  const t = z.meta.titleNode && z.children.find((c) => c.id === z.meta.titleNode);
  const h = t ? { y0: t.y, y1: t.y + t.height } : { y0: z.y + 10, y1: z.y + z.meta.top - 10 };
  const y = t ? t.y - 6 : z.y;
  const segs = edges.flatMap((e) => (e.meta.c.opacity === 0 ? [] : (e.sections || []).flatMap((s) => {
    const p = [s.startPoint, ...(s.bendPoints || []), s.endPoint]; return p.slice(1).map((b, i) => [p[i], b]);
  })));
  const free = (x0, x1) => !segs.some(([a, b]) => Math.max(a.x, b.x) >= x0 - 4 && Math.min(a.x, b.x) <= x1 + 4 && Math.max(a.y, b.y) >= h.y0 && Math.min(a.y, b.y) <= h.y1);
  const w = z.meta.hw - 32; const left = z.x + 16, right = z.x + z.width - 16 - w;
  if (free(left, left + w)) return { x: left, y, backed: false };
  if (t) return { x: t.x - 2, y, backed: false }; // the spot ELK kept free
  if (right > left && free(right, right + w)) return { x: right, y, backed: false };
  return { x: left, y, backed: true, w };
}

export async function renderGraph(compiled, direction, palettes, title) {
  const g = await elk.layout(build(compiled, direction), { layoutOptions: OPTS });
  const { boxes, edges } = collect(g);
  straighten(boxes, edges);
  evenColumns(boxes, edges, direction);
  trimZones(boxes, edges);
  centerZones(boxes, edges, DIRS[direction] || direction);
  const out = {};
  for (const [mode, P] of Object.entries(palettes)) {
    const svg = new Svg(P); const heads = [], labels = [];
    for (const z of boxes.filter((b) => b.meta.zone)) {
      const { kind, title: zt, sub } = z.meta; const hue = P.hue[kind] || P.hue.zone;
      const dash = kind === 'zone' ? ' stroke-dasharray="6 5"' : '';
      svg.push(`<rect x="${z.x}" y="${z.y}" width="${z.width}" height="${z.height}" rx="18" fill="${rgba(hue, P.zoneFill)}" stroke="${rgba(hue, P.zoneStroke)}" stroke-width="1.5"${dash}/>`);
      const at = placeHeader(z, edges);
      if (at.backed) heads.push(`<rect x="${at.x - 6}" y="${z.y + 9}" width="${at.w + 12}" height="${z.meta.top - 18}" rx="8" fill="${P.halo}"/>`,
        `<rect x="${at.x - 6}" y="${z.y + 9}" width="${at.w + 12}" height="${z.meta.top - 18}" rx="8" fill="${rgba(hue, P.zoneFill * 2)}"/>`);
      heads.push(svg.text(at.x, at.y + 27, zt, { size: T.zone, weight: 600, fill: P.hueText[kind] || P.hueText.zone, halo: !at.backed }));
      if (sub) heads.push(svg.text(at.x, at.y + 46, sub, { size: T.zoneSub, fill: P.sub, halo: !at.backed }));
    }
    for (const e of edges) for (const s of e.sections || []) {
      const { c, lines } = e.meta; if (c.opacity === 0) continue; // an invisible edge only steers the layout
      const pts = [s.startPoint, ...(s.bendPoints || []), s.endPoint]; if (e.meta.rev) pts.reverse();
      const head = c.dstArrow !== 'none', tail = c.srcArrow !== 'none';
      let line = head ? trimEnd(pts, 6) : pts; if (tail) line = trimEnd([...line].reverse(), 6).reverse();
      svg.push(`<path d="${roundedPath(line)}" fill="none" stroke="${P.edge}" stroke-width="1.6"${c.strokeDash ? ' stroke-dasharray="5 4"' : ''} stroke-linecap="round"/>`);
      if (head) svg.push(arrow(pts[pts.length - 2], pts[pts.length - 1], P.edge));
      if (tail) svg.push(arrow(pts[1], pts[0], P.edge));
      if (lines) { const l = e.labels[0]; labels.push(pill(svg, l.x, l.y, l.width, l.height, lines)); }
    }
    svg.push(...heads);
    for (const n of boxes.filter((b) => !b.meta.zone && !b.meta.title)) svg.push(card(svg, n));
    svg.push(...labels);
    out[mode] = await svg.finish(g.width, g.height, title);
  }
  return { ...out, width: g.width, height: g.height };
}
