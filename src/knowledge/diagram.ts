import type { DiagramBlock, DiagramNode } from '../core/types/knowledge.ts';
import { el, svg } from '../ui/components/dom.ts';
import type { RenderCtx } from './context.ts';

const NODE_W = 150;
const NODE_H = 48;
const GAP_X = 46;
const GAP_Y = 50;
const MAX_CHARS = 20;
let diagramCount = 0;

function wrap(text: string): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    if (line && (line + ' ' + word).length > MAX_CHARS) {
      lines.push(line);
      line = word;
    } else line = line ? line + ' ' + word : word;
  }
  if (line) lines.push(line);
  return lines.slice(0, 3);
}

/** Rang je Knoten = längster Pfad ab Quellen; Rückkanten (Zyklen) werden für den Rang ignoriert. */
function ranks(block: DiagramBlock): Map<string, number> {
  const rank = new Map(block.nodes.map((n) => [n.id, 0]));
  for (let pass = 0; pass < block.nodes.length; pass++) {
    let changed = false;
    for (const e of block.edges) {
      const next = (rank.get(e.from) ?? 0) + 1;
      if (next > (rank.get(e.to) ?? 0) && next < block.nodes.length) {
        rank.set(e.to, next);
        changed = true;
      }
    }
    if (!changed) break;
  }
  return rank;
}

/**
 * Generisches Diagramm (Ablauf, Entscheidungsbaum, Belegkette) als SVG. Layout automatisch,
 * keine Prozess-Sonderfälle. Aufbau: Knoten und Kanten erscheinen gestaffelt (`.kw-part`).
 */
export function renderDiagram(block: DiagramBlock, ctx: RenderCtx): HTMLElement {
  const fig = el('figure', 'kw-diagram');
  const rank = ranks(block);
  const maxRank = Math.max(...rank.values());
  const horizontal = block.variant !== 'tree' && maxRank <= 1; // im schmalen Panel sonst zu kleine Schrift
  const columns = new Map<number, DiagramNode[]>();
  for (const n of block.nodes) {
    const r = rank.get(n.id) ?? 0;
    columns.set(r, [...(columns.get(r) ?? []), n]);
  }
  const lanes = Math.max(...[...columns.values()].map((c) => c.length));
  const w = horizontal ? (maxRank + 1) * NODE_W + maxRank * GAP_X : lanes * NODE_W + (lanes - 1) * GAP_X;
  const h = horizontal ? lanes * NODE_H + (lanes - 1) * GAP_Y * 0.6 : (maxRank + 1) * NODE_H + maxRank * GAP_Y;
  const pos = new Map<string, { x: number; y: number }>();
  for (const [r, list] of columns) {
    list.forEach((n, i) => {
      const offset = i - (list.length - 1) / 2;
      if (horizontal) pos.set(n.id, { x: r * (NODE_W + GAP_X) + NODE_W / 2, y: h / 2 + offset * (NODE_H + GAP_Y * 0.6) });
      else pos.set(n.id, { x: w / 2 + offset * (NODE_W + GAP_X), y: r * (NODE_H + GAP_Y) + NODE_H / 2 });
    });
  }
  const pad = 14;
  const root = svg('svg', { viewBox: `${-pad} ${-pad} ${w + pad * 2} ${h + pad * 2 + 6}`, class: 'kw-svg', role: 'img', 'aria-label': block.title ?? 'Diagramm' });
  const arrowId = `kw-arrow-${diagramCount++}`;
  const marker = svg('marker', { id: arrowId, markerWidth: '8', markerHeight: '10', refX: '7', refY: '5', orient: 'auto', markerUnits: 'userSpaceOnUse' });
  marker.append(svg('path', { d: 'M0 0L8 5L0 10Z', fill: 'currentColor' }));
  root.append(svg('defs', {}));
  root.querySelector('defs')!.append(marker);
  let part = 0;
  for (const e of block.edges) {
    const a = pos.get(e.from)!;
    const b = pos.get(e.to)!;
    const back = (rank.get(e.to) ?? 0) <= (rank.get(e.from) ?? 0);
    let d: string;
    let mid: { x: number; y: number };
    if (horizontal && !back) {
      const x1 = a.x + NODE_W / 2;
      const x2 = b.x - NODE_W / 2 - 3;
      const m = (x1 + x2) / 2;
      d = `M${x1} ${a.y}C${m} ${a.y} ${m} ${b.y} ${x2} ${b.y}`;
      mid = { x: m, y: (a.y + b.y) / 2 - 7 };
    } else if (!horizontal && !back) {
      const y1 = a.y + NODE_H / 2;
      const y2 = b.y - NODE_H / 2 - 3;
      const m = (y1 + y2) / 2;
      d = `M${a.x} ${y1}C${a.x} ${m} ${b.x} ${m} ${b.x} ${y2}`;
      mid = { x: (a.x + b.x) / 2, y: m - 4 };
    } else {
      // Rückkante: außen herum
      const x = Math.max(a.x, b.x) + NODE_W / 2 + 14;
      d = `M${a.x + NODE_W / 2} ${a.y}H${x}V${b.y}H${b.x + NODE_W / 2 + 3}`;
      mid = { x, y: (a.y + b.y) / 2 };
    }
    const path = svg('path', { d, class: 'kw-edge kw-part', 'marker-end': `url(#${arrowId})`, pathLength: '1' });
    path.style.setProperty('--p', String(part++));
    root.append(path);
    if (e.label) {
      const t = svg('text', { x: String(mid.x), y: String(mid.y), class: 'kw-edge-label kw-part', 'text-anchor': 'middle' });
      t.style.setProperty('--p', String(part++));
      t.textContent = e.label;
      root.append(t);
    }
  }
  for (const n of block.nodes) {
    const p = pos.get(n.id)!;
    const g = svg('g', { class: `kw-node kw-part kw-k-${n.kind ?? 'step'}`, transform: `translate(${p.x - NODE_W / 2} ${p.y - NODE_H / 2})` });
    g.style.setProperty('--p', String(part++));
    g.append(svg('rect', { width: String(NODE_W), height: String(NODE_H), rx: n.kind === 'decision' ? '24' : '9' }));
    const lines = wrap(n.label);
    const text = svg('text', { x: String(NODE_W / 2), 'text-anchor': 'middle' });
    lines.forEach((line, i) => {
      const tspan = svg('tspan', { x: String(NODE_W / 2), y: String(NODE_H / 2 + (i - (lines.length - 1) / 2) * 14 + 4.5) });
      tspan.textContent = line;
      text.append(tspan);
    });
    g.append(text);
    root.append(g);
  }
  fig.append(root);
  // Gleichwertige Textalternative (Screenreader)
  const names = new Map(block.nodes.map((n) => [n.id, n.label]));
  const list = el('ul', 'sr');
  for (const e of block.edges) list.append(el('li', '', `${names.get(e.from)} → ${names.get(e.to)}${e.label ? ' (' + e.label + ')' : ''}`));
  fig.append(list);
  ctx.part += part;
  const details = block.nodes.filter((n) => n.detail);
  if (details.length) {
    const dl = el('dl', 'kw-legend');
    for (const n of details) dl.append(el('dt', '', n.label), el('dd', '', n.detail));
    fig.append(dl);
  }
  if (block.caption) fig.append(el('figcaption', '', block.caption));
  return fig;
}
