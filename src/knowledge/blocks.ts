import type { BlockType, KnowledgeBlock } from '../core/types/knowledge.ts';
import { el, icon } from '../ui/components/dom.ts';
import { illustration } from '../visualization/objects.ts';
import { isAllowedExternalUrl } from '../core/knowledge/inline.ts';
import type { RenderCtx } from './context.ts';
import { renderDiagram } from './diagram.ts';
import { inline, renderInline } from './inline.ts';

type Renderer<T extends KnowledgeBlock> = (block: T, ctx: RenderCtx) => HTMLElement;
type Registry = { [K in BlockType]: Renderer<Extract<KnowledgeBlock, { type: K }>> };

const part = (e: HTMLElement, ctx: RenderCtx): HTMLElement => {
  e.classList.add('kw-part');
  e.style.setProperty('--p', String(ctx.part++));
  return e;
};
const titled = (title: string | undefined, ctx: RenderCtx): HTMLElement | null => {
  if (!title) return null;
  const h = el('h4', 'kw-title');
  renderInline(h, title, ctx);
  return h;
};
const scroll = (table: HTMLElement, label: string): HTMLElement => {
  const box = el('div', 'kw-scroll');
  box.tabIndex = 0;
  box.setAttribute('role', 'region');
  box.setAttribute('aria-label', label);
  box.append(table);
  return box;
};

/**
 * Registry: Blocktyp -> generischer Renderer. Neue Blocktypen werden hier (und in Schema/Validierung)
 * ergänzt; es gibt keine prozessspezifischen Komponenten.
 */
export const blockRenderers: Registry = {
  text: (b, ctx) => inline('p', b.text, ctx, 'kw-text'),

  heading: (b, ctx) => {
    const h = el(b.level === 4 ? 'h5' : 'h4', 'kw-heading');
    renderInline(h, b.text, ctx);
    return h;
  },

  steps: (b, ctx) => {
    const box = el('div', 'kw-block');
    const t = titled(b.title, ctx);
    if (t) box.append(t);
    const ol = el('ol', 'kw-steps');
    for (const item of b.items) {
      const li = part(el('li'), ctx);
      li.append(inline('span', item.text, ctx, 'kw-step-text'));
      if (item.detail) li.append(inline('small', item.detail, ctx, 'kw-step-detail'));
      ol.append(li);
    }
    box.append(ol);
    return box;
  },

  checklist: (b, ctx) => {
    const box = el('div', 'kw-block');
    const t = titled(b.title, ctx);
    if (t) box.append(t);
    const ul = el('ul', 'kw-checklist');
    for (const item of b.items) {
      const li = part(el('li'), ctx);
      const label = el('label');
      const box1 = el('input');
      box1.type = 'checkbox';
      label.append(box1, inline('span', item, ctx));
      li.append(label);
      ul.append(li);
    }
    box.append(ul);
    return box;
  },

  table: (b, ctx) => {
    const box = el('div', 'kw-block');
    const t = titled(b.title, ctx);
    if (t) box.append(t);
    const table = el('table', 'kw-table');
    if (b.caption) table.append(el('caption', '', b.caption));
    const head = el('tr');
    for (const c of b.columns) head.append(inline('th', c, ctx));
    Array.from(head.children).forEach((c) => c.setAttribute('scope', 'col'));
    const thead = el('thead');
    thead.append(head);
    table.append(thead);
    const body = el('tbody');
    for (const row of b.rows) {
      const tr = part(el('tr'), ctx);
      row.forEach((cell, i) => {
        const td = inline(i === 0 ? 'th' : 'td', cell, ctx);
        if (i === 0) td.setAttribute('scope', 'row');
        tr.append(td);
      });
      body.append(tr);
    }
    table.append(body);
    box.append(scroll(table, b.title ?? 'Tabelle'));
    return box;
  },

  posting: (b, ctx) => {
    const box = el('div', 'kw-block kw-posting');
    const t = titled(b.title ?? 'Buchung', ctx);
    if (t) box.append(t);
    if (b.condition) box.append(inline('p', 'Gilt, wenn: ' + b.condition, ctx, 'kw-condition'));
    const table = el('table', 'kw-table kw-ledger');
    const head = el('tr');
    for (const [label, cls] of [['Konto', ''], ['Soll', 'num'], ['Haben', 'num']] as const) {
      const th = el('th', cls, label);
      th.scope = 'col';
      head.append(th);
    }
    const thead = el('thead');
    thead.append(head);
    table.append(thead);
    const body = el('tbody');
    for (const line of b.lines) {
      const tr = part(el('tr'), ctx);
      const account = el('th');
      account.scope = 'row';
      renderInline(account, line.account, ctx);
      if (line.note) account.append(inline('small', line.note, ctx));
      // Haben-Zeilen eingerückt, wie im Buchungssatz üblich
      if (line.credit) account.classList.add('credit');
      tr.append(account, el('td', 'num', line.debit ?? ''), el('td', 'num', line.credit ?? ''));
      body.append(tr);
    }
    table.append(body);
    box.append(scroll(table, b.title ?? 'Buchung mit Soll und Haben'));
    if (b.note) box.append(inline('p', b.note, ctx, 'kw-note'));
    return box;
  },

  callout: (b, ctx) => {
    const labels = { info: 'Hinweis', tip: 'Tipp', warning: 'Achtung' } as const;
    const box = el('aside', `kw-callout kw-${b.kind}`);
    box.setAttribute('role', 'note');
    const head = el('strong', 'kw-callout-title');
    renderInline(head, b.title ?? labels[b.kind], ctx);
    box.append(head, inline('p', b.text, ctx));
    return box;
  },

  troubleshoot: (b, ctx) => {
    const box = el('div', 'kw-block');
    const t = titled(b.title, ctx);
    if (t) box.append(t);
    for (const item of b.items) {
      const row = part(el('div', 'kw-trouble'), ctx);
      const msg = el('p', 'kw-message');
      msg.append(el('span', 'kw-label', item.exact === false ? 'Meldung (sinngemäß)' : 'Meldung'), el('q', '', item.message));
      const dl = el('dl');
      dl.append(el('dt', '', 'Ursache'), inline('dd', item.cause, ctx), el('dt', '', 'Lösung'), inline('dd', item.solution, ctx));
      row.append(msg, dl);
      box.append(row);
    }
    return box;
  },

  details: (b, ctx) => {
    const d = el('details', 'kw-details');
    const summary = el('summary');
    renderInline(summary, b.summary, ctx);
    d.append(summary);
    const body = el('div', 'kw-details-body');
    for (const inner of b.blocks) body.append(blockRenderers[inner.type](inner as never, ctx));
    d.append(body);
    return d;
  },

  diagram: (b, ctx) => renderDiagram(b, ctx),

  illustration: (b, ctx) => {
    const fig = part(el('figure', 'kw-illustration'), ctx);
    fig.append(illustration(b.name));
    if (b.caption) fig.append(el('figcaption', '', b.caption));
    return fig;
  },

  definitions: (b, ctx) => {
    const box = el('div', 'kw-block');
    const t = titled(b.title, ctx);
    if (t) box.append(t);
    const dl = el('dl', 'kw-defs');
    for (const item of b.items) {
      const row = part(el('div'), ctx);
      const dt = el('dt');
      renderInline(dt, item.term, ctx);
      row.append(dt, inline('dd', item.text, ctx));
      dl.append(row);
    }
    box.append(dl);
    return box;
  },

  links: (b, ctx) => {
    const box = el('div', 'kw-block');
    const t = titled(b.title, ctx);
    if (t) box.append(t);
    const ul = el('ul', 'kw-links');
    for (const item of b.items) {
      const li = part(el('li'), ctx);
      if (item.url && isAllowedExternalUrl(item.url)) {
        const a = el('a', 'kw-link');
        a.href = item.url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.append(item.label, icon('external'));
        li.append(a);
      } else {
        const btn = el('button', 'kw-link');
        btn.type = 'button';
        btn.append(item.label, icon('arrow'));
        btn.onclick = () =>
          item.process
            ? ctx.navigate(item.step ? { type: 'process', processId: item.process, stepId: item.step } : { type: 'process', processId: item.process })
            : ctx.navigate({ type: 'step', stepId: item.step! });
        li.append(btn);
      }
      if (item.note) li.append(inline('small', item.note, ctx));
      ul.append(li);
    }
    box.append(ul);
    return box;
  },
};

export function renderBlock(block: KnowledgeBlock, ctx: RenderCtx): HTMLElement {
  const render = blockRenderers[block.type] as Renderer<KnowledgeBlock> | undefined;
  if (!render) return el('p', 'kw-text', `Nicht unterstützter Inhalt: ${String((block as { type: unknown }).type)}`);
  return render(block, ctx);
}
