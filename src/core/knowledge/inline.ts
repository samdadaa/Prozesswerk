/**
 * Kleine, sichere Inline-Syntax für Wissenstexte. Kein HTML: Ergebnis sind Tokens,
 * die der Renderer ausschließlich über textContent/DOM-APIs ausgibt.
 *
 *   **fett**   *kursiv*   `Code/Feldname`   [Text](Ziel)
 *
 * Ziele: `process:<id>`, `process:<id>#<knoten>`, `step:<knoten>` oder `https://learn.microsoft.com/...`.
 */
export type InlineToken =
  | { kind: 'text'; text: string }
  | { kind: 'strong'; text: string }
  | { kind: 'em'; text: string }
  | { kind: 'code'; text: string }
  | { kind: 'link'; text: string; target: LinkTarget };

export type LinkTarget =
  | { type: 'process'; processId: string; stepId?: string }
  | { type: 'step'; stepId: string }
  | { type: 'external'; url: string };

const ID = '[A-Za-z][A-Za-z0-9._-]{0,63}';
const PROCESS = new RegExp(`^process:(${ID})(?:#(${ID}))?$`);
const STEP = new RegExp(`^step:(${ID})$`);

export function isAllowedExternalUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && u.hostname === 'learn.microsoft.com' && !u.username && !u.password;
  } catch {
    return false;
  }
}

/** Liefert null für ungültige/nicht erlaubte Ziele. */
export function parseTarget(raw: string): LinkTarget | null {
  const p = PROCESS.exec(raw);
  if (p?.[1]) return p[2] ? { type: 'process', processId: p[1], stepId: p[2] } : { type: 'process', processId: p[1] };
  const s = STEP.exec(raw);
  if (s?.[1]) return { type: 'step', stepId: s[1] };
  return isAllowedExternalUrl(raw) ? { type: 'external', url: raw } : null;
}

const TOKEN = /\*\*([^*]+)\*\*|\*([^*\s][^*]*)\*|`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)/g;

/** Zerlegt Text; ungültige Linkziele bleiben als normaler Text stehen (Validierung meldet sie separat). */
export function parseInline(text: string): InlineToken[] {
  const out: InlineToken[] = [];
  let last = 0;
  for (const m of text.matchAll(TOKEN)) {
    if (m.index > last) out.push({ kind: 'text', text: text.slice(last, m.index) });
    if (m[1] !== undefined) out.push({ kind: 'strong', text: m[1] });
    else if (m[2] !== undefined) out.push({ kind: 'em', text: m[2] });
    else if (m[3] !== undefined) out.push({ kind: 'code', text: m[3] });
    else {
      const target = parseTarget(m[5] ?? '');
      out.push(target ? { kind: 'link', text: m[4] ?? '', target } : { kind: 'text', text: m[0] });
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ kind: 'text', text: text.slice(last) });
  return out;
}

/** Alle Link-Syntaxen im Text samt Parse-Ergebnis (für Validierung ungültiger Ziele). */
export function findLinks(text: string): { raw: string; target: LinkTarget | null }[] {
  return [...text.matchAll(/\[[^\]]+\]\(([^)\s]*)\)/g)].map((m) => ({ raw: m[1] ?? '', target: parseTarget(m[1] ?? '') }));
}
