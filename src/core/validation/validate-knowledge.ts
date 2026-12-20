import type {
  DiagramEdge, DiagramNode, KnowledgeArticle, KnowledgeBlock, KnowledgeSection, KnowledgeSource, LinkItem,
  PostingLine, TroubleshootItem,
} from '../types/knowledge.ts';
import { CALLOUT_KINDS, DIAGRAM_NODE_KINDS, DIAGRAM_VARIANTS, ILLUSTRATIONS, SECTION_KINDS } from '../types/knowledge.ts';
import { findLinks, isAllowedExternalUrl, type LinkTarget } from '../knowledge/inline.ts';
import type { Collector} from './guards.ts';
import { checkUnknownKeys, isObject, join, optString, reqId, reqString, type Json } from './guards.ts';

export const MAX_DETAILS_DEPTH = 2;
const REVIEWED = /^\d{4}-\d{2}-\d{2}$/;

function list(c: Collector, raw: unknown, path: string, min = 0, max = 200): unknown[] | undefined {
  if (!Array.isArray(raw)) {
    c.error('invalid-type', path, 'Muss eine Liste sein.');
    return undefined;
  }
  if (raw.length < min) c.error('too-few-items', path, `Mindestens ${min} Einträge erforderlich.`);
  if (raw.length > max) c.error('too-many-items', path, `Höchstens ${max} Einträge erlaubt.`);
  return raw;
}

function strings(c: Collector, raw: unknown, path: string, min = 1, max = 200): string[] {
  const out: string[] = [];
  list(c, raw, path, min, max)?.forEach((v, i) => {
    if (typeof v !== 'string' || v.trim() === '') c.error('invalid-type', join(path, i), 'Muss ein nicht leerer Text sein.');
    else out.push(v);
  });
  return out;
}

function parseBlock(c: Collector, raw: unknown, path: string, depth: number): KnowledgeBlock | undefined {
  if (!isObject(raw)) {
    c.error('invalid-type', path, 'Block muss ein Objekt sein.');
    return undefined;
  }
  const keys = (extra: string[]) => checkUnknownKeys(c, raw, ['type', ...extra], path);
  switch (raw.type) {
    case 'text': {
      keys(['text']);
      const text = reqString(c, raw, 'text', path);
      return text ? { type: 'text', text } : undefined;
    }
    case 'heading': {
      keys(['text', 'level']);
      const text = reqString(c, raw, 'text', path);
      if (raw.level !== undefined && raw.level !== 3 && raw.level !== 4) c.error('invalid-value', join(path, 'level'), 'level muss 3 oder 4 sein.');
      return text ? { type: 'heading', text, ...(raw.level === 3 || raw.level === 4 ? { level: raw.level } : {}) } : undefined;
    }
    case 'steps': {
      keys(['title', 'items']);
      const title = optString(c, raw, 'title', path);
      const items: { text: string; detail?: string }[] = [];
      list(c, raw.items, join(path, 'items'), 1, 30)?.forEach((it, i) => {
        const p = join(join(path, 'items'), i);
        if (!isObject(it)) return c.error('invalid-type', p, 'Schritt muss ein Objekt sein.');
        checkUnknownKeys(c, it, ['text', 'detail'], p);
        const text = reqString(c, it, 'text', p);
        const detail = optString(c, it, 'detail', p);
        if (text) items.push({ text, ...(detail ? { detail } : {}) });
      });
      return { type: 'steps', ...(title ? { title } : {}), items };
    }
    case 'checklist': {
      keys(['title', 'items']);
      const title = optString(c, raw, 'title', path);
      return { type: 'checklist', ...(title ? { title } : {}), items: strings(c, raw.items, join(path, 'items'), 1, 30) };
    }
    case 'table': {
      keys(['title', 'columns', 'rows', 'caption']);
      const title = optString(c, raw, 'title', path);
      const caption = optString(c, raw, 'caption', path);
      const columns = strings(c, raw.columns, join(path, 'columns'), 2, 8);
      const rows: string[][] = [];
      list(c, raw.rows, join(path, 'rows'), 1, 40)?.forEach((r, i) => {
        const p = join(join(path, 'rows'), i);
        const cells = strings(c, r, p, 1, 8);
        if (columns.length && cells.length !== columns.length) c.error('row-width', p, `Zeile hat ${cells.length} statt ${columns.length} Zellen.`);
        rows.push(cells);
      });
      return { type: 'table', ...(title ? { title } : {}), ...(caption ? { caption } : {}), columns, rows };
    }
    case 'posting': {
      keys(['title', 'condition', 'lines', 'note']);
      const title = optString(c, raw, 'title', path);
      const condition = optString(c, raw, 'condition', path);
      const note = optString(c, raw, 'note', path);
      const lines: PostingLine[] = [];
      list(c, raw.lines, join(path, 'lines'), 2, 20)?.forEach((l, i) => {
        const p = join(join(path, 'lines'), i);
        if (!isObject(l)) return c.error('invalid-type', p, 'Buchungszeile muss ein Objekt sein.');
        checkUnknownKeys(c, l, ['account', 'debit', 'credit', 'note'], p);
        const account = reqString(c, l, 'account', p);
        const debit = optString(c, l, 'debit', p);
        const credit = optString(c, l, 'credit', p);
        const n = optString(c, l, 'note', p);
        if (!!debit === !!credit) c.error('posting-side', p, 'Genau eine Seite angeben: debit (Soll) ODER credit (Haben).');
        if (account) lines.push({ account, ...(debit ? { debit } : {}), ...(credit ? { credit } : {}), ...(n ? { note: n } : {}) });
      });
      if (!lines.some((l) => l.debit) || !lines.some((l) => l.credit)) c.error('posting-balance', path, 'Eine Buchung braucht mindestens eine Soll- und eine Haben-Zeile.');
      return { type: 'posting', ...(title ? { title } : {}), ...(condition ? { condition } : {}), lines, ...(note ? { note } : {}) };
    }
    case 'callout': {
      keys(['kind', 'title', 'text']);
      const title = optString(c, raw, 'title', path);
      const text = reqString(c, raw, 'text', path);
      const kind = (CALLOUT_KINDS as readonly unknown[]).includes(raw.kind) ? (raw.kind as (typeof CALLOUT_KINDS)[number]) : undefined;
      if (!kind) c.error('invalid-value', join(path, 'kind'), `kind muss einer von ${CALLOUT_KINDS.join(', ')} sein.`);
      return kind && text ? { type: 'callout', kind, ...(title ? { title } : {}), text } : undefined;
    }
    case 'troubleshoot': {
      keys(['title', 'items']);
      const title = optString(c, raw, 'title', path);
      const items: TroubleshootItem[] = [];
      list(c, raw.items, join(path, 'items'), 1, 20)?.forEach((it, i) => {
        const p = join(join(path, 'items'), i);
        if (!isObject(it)) return c.error('invalid-type', p, 'Eintrag muss ein Objekt sein.');
        checkUnknownKeys(c, it, ['message', 'exact', 'cause', 'solution'], p);
        const message = reqString(c, it, 'message', p);
        const cause = reqString(c, it, 'cause', p);
        const solution = reqString(c, it, 'solution', p);
        if (it.exact !== undefined && typeof it.exact !== 'boolean') c.error('invalid-type', join(p, 'exact'), 'exact muss true oder false sein.');
        if (message && cause && solution) items.push({ message, ...(typeof it.exact === 'boolean' ? { exact: it.exact } : {}), cause, solution });
      });
      return { type: 'troubleshoot', ...(title ? { title } : {}), items };
    }
    case 'details': {
      keys(['summary', 'blocks']);
      const summary = reqString(c, raw, 'summary', path);
      if (depth >= MAX_DETAILS_DEPTH) c.error('details-depth', path, `Aufklappbereiche dürfen höchstens ${MAX_DETAILS_DEPTH} Ebenen tief verschachtelt sein.`);
      const blocks = parseBlocks(c, raw.blocks, join(path, 'blocks'), depth + 1);
      return summary ? { type: 'details', summary, blocks } : undefined;
    }
    case 'diagram': {
      keys(['variant', 'title', 'caption', 'nodes', 'edges']);
      const title = optString(c, raw, 'title', path);
      const caption = optString(c, raw, 'caption', path);
      const variant = (DIAGRAM_VARIANTS as readonly unknown[]).includes(raw.variant) ? (raw.variant as (typeof DIAGRAM_VARIANTS)[number]) : undefined;
      if (!variant) c.error('invalid-value', join(path, 'variant'), `variant muss einer von ${DIAGRAM_VARIANTS.join(', ')} sein.`);
      const nodes: DiagramNode[] = [];
      const ids = new Set<string>();
      list(c, raw.nodes, join(path, 'nodes'), 2, 16)?.forEach((n, i) => {
        const p = join(join(path, 'nodes'), i);
        if (!isObject(n)) return c.error('invalid-type', p, 'Knoten muss ein Objekt sein.');
        checkUnknownKeys(c, n, ['id', 'label', 'kind', 'detail'], p);
        const id = reqId(c, n, 'id', p);
        const label = reqString(c, n, 'label', p);
        const detail = optString(c, n, 'detail', p);
        let kind: DiagramNode['kind'];
        if (n.kind !== undefined) {
          if ((DIAGRAM_NODE_KINDS as readonly unknown[]).includes(n.kind)) kind = n.kind as DiagramNode['kind'];
          else c.error('invalid-value', join(p, 'kind'), `kind muss einer von ${DIAGRAM_NODE_KINDS.join(', ')} sein.`);
        }
        if (id) {
          if (ids.has(id)) c.error('duplicate-diagram-node', join(p, 'id'), `Diagrammknoten "${id}" ist nicht eindeutig.`);
          ids.add(id);
        }
        if (id && label) nodes.push({ id, label, ...(kind ? { kind } : {}), ...(detail ? { detail } : {}) });
      });
      const edges: DiagramEdge[] = [];
      list(c, raw.edges, join(path, 'edges'), 1, 30)?.forEach((e, i) => {
        const p = join(join(path, 'edges'), i);
        if (!isObject(e)) return c.error('invalid-type', p, 'Kante muss ein Objekt sein.');
        checkUnknownKeys(c, e, ['from', 'to', 'label'], p);
        const from = reqId(c, e, 'from', p);
        const to = reqId(c, e, 'to', p);
        const label = optString(c, e, 'label', p);
        if (from && !ids.has(from)) c.error('dangling-diagram-edge', join(p, 'from'), `Unbekannter Diagrammknoten "${from}".`);
        if (to && !ids.has(to)) c.error('dangling-diagram-edge', join(p, 'to'), `Unbekannter Diagrammknoten "${to}".`);
        if (from && to) edges.push({ from, to, ...(label ? { label } : {}) });
      });
      if (variant === 'tree') {
        const outs = new Map<string, number>();
        edges.forEach((e) => outs.set(e.from, (outs.get(e.from) ?? 0) + 1));
        for (const [id, n] of outs) {
          const node = nodes.find((x) => x.id === id);
          if (n > 1) {
            if (node?.kind !== 'decision') c.error('tree-branch', path, `Verzweigung an "${id}" muss kind "decision" haben.`);
            edges.filter((e) => e.from === id && !e.label).forEach(() => c.error('tree-branch-label', path, `Zweige an "${id}" brauchen eine Beschriftung.`));
          }
        }
      }
      return variant ? { type: 'diagram', variant, ...(title ? { title } : {}), ...(caption ? { caption } : {}), nodes, edges } : undefined;
    }
    case 'illustration': {
      keys(['name', 'caption']);
      const caption = optString(c, raw, 'caption', path);
      const name = (ILLUSTRATIONS as readonly unknown[]).includes(raw.name) ? (raw.name as (typeof ILLUSTRATIONS)[number]) : undefined;
      if (!name) c.error('invalid-value', join(path, 'name'), `Unbekannte Illustration "${String(raw.name)}".`);
      return name ? { type: 'illustration', name, ...(caption ? { caption } : {}) } : undefined;
    }
    case 'definitions': {
      keys(['title', 'items']);
      const title = optString(c, raw, 'title', path);
      const items: { term: string; text: string }[] = [];
      list(c, raw.items, join(path, 'items'), 1, 40)?.forEach((it, i) => {
        const p = join(join(path, 'items'), i);
        if (!isObject(it)) return c.error('invalid-type', p, 'Eintrag muss ein Objekt sein.');
        checkUnknownKeys(c, it, ['term', 'text'], p);
        const term = reqString(c, it, 'term', p);
        const text = reqString(c, it, 'text', p);
        if (term && text) items.push({ term, text });
      });
      return { type: 'definitions', ...(title ? { title } : {}), items };
    }
    case 'links': {
      keys(['title', 'items']);
      const title = optString(c, raw, 'title', path);
      const items: LinkItem[] = [];
      list(c, raw.items, join(path, 'items'), 1, 20)?.forEach((it, i) => {
        const p = join(join(path, 'items'), i);
        if (!isObject(it)) return c.error('invalid-type', p, 'Verweis muss ein Objekt sein.');
        checkUnknownKeys(c, it, ['label', 'process', 'step', 'url', 'note'], p);
        const label = reqString(c, it, 'label', p);
        const process = it.process === undefined ? undefined : reqId(c, it, 'process', p);
        const step = it.step === undefined ? undefined : reqId(c, it, 'step', p);
        const url = optString(c, it, 'url', p);
        const note = optString(c, it, 'note', p);
        if (url !== undefined && !isAllowedExternalUrl(url)) c.error('invalid-url', join(p, 'url'), 'Nur https://learn.microsoft.com/ ist als externe Quelle erlaubt.');
        if (!process && !step && !url) c.error('empty-link', p, 'Verweis braucht process, step oder url.');
        if (url && (process || step)) c.error('ambiguous-link', p, 'url nicht mit process/step kombinieren.');
        if (label) items.push({ label, ...(process ? { process } : {}), ...(step ? { step } : {}), ...(url ? { url } : {}), ...(note ? { note } : {}) });
      });
      return { type: 'links', ...(title ? { title } : {}), items };
    }
    default:
      c.error('unknown-block-type', join(path, 'type'), `Unbekannter Blocktyp ${JSON.stringify(raw.type)}.`);
      return undefined;
  }
}

function parseBlocks(c: Collector, raw: unknown, path: string, depth: number): KnowledgeBlock[] {
  const out: KnowledgeBlock[] = [];
  list(c, raw, path, 1, 40)?.forEach((b, i) => {
    const p = parseBlock(c, b, join(path, i), depth);
    if (p) out.push(p);
  });
  return out;
}

function parseSection(c: Collector, raw: unknown, path: string): KnowledgeSection | undefined {
  if (!isObject(raw)) {
    c.error('invalid-type', path, 'Abschnitt muss ein Objekt sein.');
    return undefined;
  }
  checkUnknownKeys(c, raw, ['id', 'kind', 'title', 'blocks'], path);
  const id = reqId(c, raw, 'id', path);
  const title = optString(c, raw, 'title', path);
  const kind = (SECTION_KINDS as readonly unknown[]).includes(raw.kind) ? (raw.kind as KnowledgeSection['kind']) : undefined;
  if (!kind) c.error('invalid-value', join(path, 'kind'), `kind muss einer von ${SECTION_KINDS.join(', ')} sein.`);
  const blocks = parseBlocks(c, raw.blocks, join(path, 'blocks'), 0);
  return id && kind ? { id, kind, ...(title ? { title } : {}), blocks } : undefined;
}

export function parseKnowledge(c: Collector, raw: unknown, path: string): KnowledgeArticle | undefined {
  if (!isObject(raw)) {
    c.error('invalid-type', path, 'knowledge muss ein Objekt sein.');
    return undefined;
  }
  const r: Json = raw;
  checkUnknownKeys(c, r, ['lead', 'scope', 'reviewed', 'sections', 'sources'], path);
  const lead = reqString(c, r, 'lead', path);
  const scope = optString(c, r, 'scope', path);
  const reviewed = optString(c, r, 'reviewed', path);
  if (reviewed && !REVIEWED.test(reviewed)) c.error('invalid-date', join(path, 'reviewed'), 'reviewed muss YYYY-MM-DD sein.');
  const sections: KnowledgeSection[] = [];
  const ids = new Set<string>();
  list(c, r.sections, join(path, 'sections'), 1, 20)?.forEach((s, i) => {
    const p = parseSection(c, s, join(join(path, 'sections'), i));
    if (!p) return;
    if (ids.has(p.id)) c.error('duplicate-section-id', join(join(path, 'sections'), i), `Abschnitts-ID "${p.id}" ist nicht eindeutig.`);
    ids.add(p.id);
    sections.push(p);
  });
  const sources: KnowledgeSource[] = [];
  list(c, r.sources, join(path, 'sources'), 1, 20)?.forEach((s, i) => {
    const p = join(join(path, 'sources'), i);
    if (!isObject(s)) return c.error('invalid-type', p, 'Quelle muss ein Objekt sein.');
    checkUnknownKeys(c, s, ['title', 'url'], p);
    const title = reqString(c, s, 'title', p);
    const url = reqString(c, s, 'url', p);
    if (url && !isAllowedExternalUrl(url)) c.error('invalid-url', join(p, 'url'), 'Quellen müssen auf https://learn.microsoft.com/ verweisen.');
    if (title && url) sources.push({ title, url });
  });
  return lead ? { lead, ...(scope ? { scope } : {}), ...(reviewed ? { reviewed } : {}), sections, sources } : undefined;
}

/** Besucht jeden Text mit Inline-Syntax samt JSON-Pfad (für Linkprüfung). */
export function forEachInlineText(a: KnowledgeArticle, base: string, visit: (text: string, path: string) => void): void {
  visit(a.lead, join(base, 'lead'));
  if (a.scope) visit(a.scope, join(base, 'scope'));
  const walk = (blocks: KnowledgeBlock[], bp: string) =>
    blocks.forEach((b, i) => {
      const p = join(bp, i);
      switch (b.type) {
        case 'text': visit(b.text, join(p, 'text')); break;
        case 'steps': b.items.forEach((it, j) => { visit(it.text, `${p}.items[${j}].text`); if (it.detail) visit(it.detail, `${p}.items[${j}].detail`); }); break;
        case 'checklist': b.items.forEach((t, j) => visit(t, `${p}.items[${j}]`)); break;
        case 'table': b.rows.forEach((r, j) => r.forEach((t, k) => visit(t, `${p}.rows[${j}][${k}]`))); break;
        case 'posting': b.lines.forEach((l, j) => { if (l.note) visit(l.note, `${p}.lines[${j}].note`); }); if (b.note) visit(b.note, join(p, 'note')); break;
        case 'callout': visit(b.text, join(p, 'text')); break;
        case 'troubleshoot': b.items.forEach((it, j) => { visit(it.cause, `${p}.items[${j}].cause`); visit(it.solution, `${p}.items[${j}].solution`); }); break;
        case 'definitions': b.items.forEach((it, j) => visit(it.text, `${p}.items[${j}].text`)); break;
        case 'details': walk(b.blocks, join(p, 'blocks')); break;
        default: break;
      }
    });
  a.sections.forEach((s, i) => walk(s.blocks, `${base}.sections[${i}].blocks`));
}

/** Alle Verweisziele eines Artikels: Inline-Links und `links`-Blöcke. Ungültige Inline-Ziele werden gemeldet. */
export function collectKnowledgeTargets(a: KnowledgeArticle, base: string, c?: Collector): { path: string; target: LinkTarget }[] {
  const out: { path: string; target: LinkTarget }[] = [];
  forEachInlineText(a, base, (text, path) => {
    for (const l of findLinks(text)) {
      if (l.target) out.push({ path, target: l.target });
      else c?.error('invalid-link-target', path, `Ungültiges Linkziel "${l.raw}" (erlaubt: process:<id>[#<schritt>], step:<schritt>, https://learn.microsoft.com/…).`);
    }
  });
  const walk = (blocks: KnowledgeBlock[], bp: string) =>
    blocks.forEach((b, i) => {
      const p = join(bp, i);
      if (b.type === 'details') walk(b.blocks, join(p, 'blocks'));
      if (b.type === 'links') {
        b.items.forEach((it, j) => {
          const ip = `${p}.items[${j}]`;
          if (it.process) out.push({ path: ip, target: it.step ? { type: 'process', processId: it.process, stepId: it.step } : { type: 'process', processId: it.process } });
          else if (it.step) out.push({ path: ip, target: { type: 'step', stepId: it.step } });
        });
      }
    });
  a.sections.forEach((s, i) => walk(s.blocks, `${base}.sections[${i}].blocks`));
  return out;
}
