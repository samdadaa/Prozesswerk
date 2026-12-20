import { parseInline } from '../core/knowledge/inline.ts';
import { el, icon } from '../ui/components/dom.ts';
import type { RenderCtx } from './context.ts';

/**
 * Gibt Text mit Inline-Syntax in `parent` aus. Ausschließlich DOM-APIs/textContent – nie innerHTML.
 * Jedes Wort steckt in einem `.kw-w`, damit der Aufbau wortweise erscheinen kann.
 */
export function renderInline(parent: HTMLElement, text: string, ctx: RenderCtx): void {
  const word = (child: Node | string): HTMLSpanElement => {
    const s = el('span', 'kw-w');
    s.style.setProperty('--i', String(ctx.word++));
    s.append(child);
    return s;
  };
  for (const token of parseInline(text)) {
    if (token.kind === 'text') {
      for (const piece of token.text.split(/(\s+)/)) {
        if (piece === '') continue;
        if (/^\s+$/.test(piece)) parent.append(piece);
        else parent.append(word(piece));
      }
    } else if (token.kind === 'strong') parent.append(word(el('strong', '', token.text)));
    else if (token.kind === 'em') parent.append(word(el('em', '', token.text)));
    else if (token.kind === 'code') parent.append(word(el('code', '', token.text)));
    else if (token.target.type === 'external') {
      const a = el('a', 'kw-link');
      a.href = token.target.url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.append(token.text, icon('external'));
      parent.append(word(a));
    } else {
      const target = token.target;
      const b = el('button', 'kw-link');
      b.type = 'button';
      b.textContent = token.text;
      b.onclick = () => ctx.navigate(target);
      parent.append(word(b));
    }
  }
}

export function inline(tag: 'p' | 'span' | 'div' | 'li' | 'td' | 'th' | 'dd' | 'small', text: string, ctx: RenderCtx, cls = ''): HTMLElement {
  const e = el(tag, cls);
  renderInline(e, text, ctx);
  return e;
}
