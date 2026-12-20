import { SECTION_LABELS, type KnowledgeArticle } from '../core/types/knowledge.ts';
import type { ProcessNode } from '../core/types/process.ts';
import { el } from '../ui/components/dom.ts';
import { renderBlock } from './blocks.ts';
import type { RenderCtx } from './context.ts';
import { fallbackArticle } from './fallback.ts';
import { inline, renderInline } from './inline.ts';
import { unitDuration, type RevealUnit } from './sequencer.ts';

export interface DomUnit extends RevealUnit {
  el: HTMLElement;
}

export interface BuiltArticle {
  element: HTMLElement;
  heading: HTMLElement;
  units: DomUnit[];
  /** True, wenn kein hinterlegter Artikel, sondern die Kurzinfo gezeigt wird. */
  fallback: boolean;
}

/**
 * Baut den Artikel zu einem Prozessschritt. Alle Einheiten starten sichtbar; wer animiert aufbauen will,
 * ruft `prepare()` (blendet aus) und übergibt `units` an den Sequencer.
 */
export function buildArticle(node: ProcessNode, stepLabel: string, ctx: Omit<RenderCtx, 'word' | 'part'>): BuiltArticle {
  const fallback = !node.knowledge;
  const article: KnowledgeArticle = node.knowledge ?? fallbackArticle(node);
  const rc: RenderCtx = { ...ctx, word: 0, part: 0 };
  const root = el('article', 'kw-article');
  const units: DomUnit[] = [];

  const unit = (e: HTMLElement) => {
    const entry: DomUnit = {
      el: e,
      duration: unitDuration(rc.word, rc.part),
      show() {
        e.hidden = false;
        e.classList.add('kw-in');
      },
    };
    units.push(entry);
    rc.word = 0;
    rc.part = 0;
  };

  const head = el('div', 'kw-head');
  const heading = el('h2', 'kw-h2', node.title);
  heading.tabIndex = -1;
  head.append(el('div', 'eyebrow', stepLabel), heading);
  const lead = inline('p', article.lead, rc, 'kw-lead');
  head.append(lead);
  root.append(head);
  unit(head);

  if (article.scope) {
    const scope = el('aside', 'kw-scope');
    scope.setAttribute('role', 'note');
    scope.append(el('strong', '', 'Gültigkeit '));
    renderInline(scope, article.scope, rc);
    root.append(scope);
    unit(scope);
  }

  const sections: { title: string; el: HTMLElement }[] = [];
  for (const s of article.sections) {
    const title = s.title ?? SECTION_LABELS[s.kind];
    const h = el('h3', 'kw-h3', title);
    const sec = el('section', `kw-section kw-s-${s.kind}`);
    sec.setAttribute('aria-label', title);
    sec.dataset.section = s.id;
    const first = h;
    root.append(sec);
    sec.append(first);
    sections.push({ title, el: sec });
    unit(first);
    for (const block of s.blocks) {
      const node = renderBlock(block, rc);
      sec.append(node);
      unit(node);
    }
  }

  if (article.sources.length) {
    const src = el('section', 'kw-section kw-sources');
    src.setAttribute('aria-label', 'Quellen');
    const h = el('h3', 'kw-h3', 'Quellen');
    const ul = el('ul', 'kw-links');
    for (const s of article.sources) {
      const li = el('li', 'kw-part');
      li.style.setProperty('--p', String(rc.part++));
      const a = el('a', 'kw-link');
      a.href = s.url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = s.title;
      li.append(a);
      ul.append(li);
    }
    src.append(h, ul);
    if (article.reviewed) src.append(el('small', 'kw-reviewed', `Fachlich geprüft am ${article.reviewed}. Maßgeblich bleibt die aktuelle Microsoft-Dokumentation.`));
    root.append(src);
    unit(src);
  }

  // Sprungmarken (statisch, nicht animiert) – nur bei längeren Artikeln
  if (sections.length >= 4) {
    const nav = el('div', 'kw-toc');
    nav.setAttribute('role', 'navigation');
    nav.setAttribute('aria-label', 'Inhalt dieses Artikels');
    for (const s of sections) {
      const b = el('button', 'kw-chip', s.title);
      b.type = 'button';
      b.onclick = () => {
        // Auch bei noch nicht eingeblendeten Abschnitten: Aufbau überspringen, dann dorthin scrollen
        ctx.revealAll?.();
        s.el.scrollIntoView({ block: 'start', behavior: 'smooth' });
        s.el.querySelector<HTMLElement>('h3')?.focus?.();
      };
      nav.append(b);
    }
    head.after(nav);
  }

  return { element: root, heading, units, fallback };
}

/** Blendet alle Einheiten aus (Voraussetzung für animierten Aufbau). */
export function prepare(built: BuiltArticle): void {
  for (const u of built.units) u.el.hidden = true;
}
