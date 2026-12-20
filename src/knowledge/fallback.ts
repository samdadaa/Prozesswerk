import type { ProcessNode } from '../core/types/process.ts';
import type { KnowledgeArticle, KnowledgeSection } from '../core/types/knowledge.ts';

/**
 * Kurzinfo aus den vorhandenen Knotenfeldern, wenn kein Wissensartikel hinterlegt ist.
 * Erfindet nichts: nur, was in der Prozessdefinition steht.
 */
export function fallbackArticle(node: ProcessNode): KnowledgeArticle {
  const sections: KnowledgeSection[] = [];
  const defs = [
    node.actor ? { term: 'Rolle', text: node.actor } : null,
    node.bcPage ? { term: 'BC-Seite', text: node.bcPage } : null,
    node.document ? { term: 'Beleg', text: node.document } : null,
  ].filter((d): d is { term: string; text: string } => d !== null);
  if (defs.length) sections.push({ id: 'pages', kind: 'pages', title: 'Wo und durch wen', blocks: [{ type: 'definitions', items: defs }] });
  if (node.prerequisites?.length) sections.push({ id: 'prerequisites', kind: 'prerequisites', blocks: node.prerequisites.map((text) => ({ type: 'text' as const, text })) });
  if (node.effects?.length) sections.push({ id: 'postings', kind: 'postings', title: 'Auswirkung', blocks: node.effects.map((e) => ({ type: 'text' as const, text: e.text })) });
  if (node.notes?.length) sections.push({ id: 'notes', kind: 'background', title: 'Hinweis', blocks: node.notes.map((text) => ({ type: 'callout' as const, kind: 'info' as const, text })) });
  sections.push({
    id: 'pending',
    kind: 'background',
    title: 'Ausführlicher Wissensartikel',
    blocks: [{ type: 'callout', kind: 'info', text: 'Für diesen Schritt liegt noch kein ausführlicher Wissensartikel vor. Oben stehen die Kerninformationen aus der Prozessdefinition.' }],
  });
  return { lead: node.description, sections, sources: [] };
}
