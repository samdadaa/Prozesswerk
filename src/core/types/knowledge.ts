/**
 * Wissensvertrag (additiv zu Prozessvertrag v1, siehe docs/KNOWLEDGE.md).
 * Reine Daten: keine Darstellung, kein HTML. Texte nutzen eine kleine, sichere Inline-Syntax
 * (**fett**, `code`, [Text](Ziel)) – siehe src/core/knowledge/inline.ts.
 */

export const SECTION_KINDS = [
  'background',
  'prerequisites',
  'setup',
  'pages',
  'howto',
  'options',
  'decision-help',
  'postings',
  'followup',
  'errors',
  'corrections',
  'transfers',
  'example',
] as const;
export type SectionKind = (typeof SECTION_KINDS)[number];

/** Anzeigenamen der Abschnittsarten (Standardüberschriften, per `title` überschreibbar). */
export const SECTION_LABELS: Readonly<Record<SectionKind, string>> = {
  background: 'Fachlicher Hintergrund',
  prerequisites: 'Voraussetzungen',
  setup: 'Erforderliche Einrichtung',
  pages: 'Seiten, Felder und Aktionen',
  howto: 'So gehen Sie vor',
  options: 'Funktionen und Optionen',
  'decision-help': 'Entscheidungshilfe',
  postings: 'Belege, Posten und Buchungen',
  followup: 'Wie es weitergeht',
  errors: 'Typische Fehler',
  corrections: 'Korrekturen und Storno',
  transfers: 'Umbuchungen und Umlagerungen',
  example: 'Praxisbeispiel',
};

export const CALLOUT_KINDS = ['info', 'tip', 'warning'] as const;
export type CalloutKind = (typeof CALLOUT_KINDS)[number];

export const DIAGRAM_VARIANTS = ['flow', 'tree', 'chain'] as const;
export type DiagramVariant = (typeof DIAGRAM_VARIANTS)[number];

export const DIAGRAM_NODE_KINDS = ['step', 'decision', 'document', 'posting', 'ledger', 'end'] as const;
export type DiagramNodeKind = (typeof DIAGRAM_NODE_KINDS)[number];

/** Namen vorhandener, wiederverwendbarer Illustrationen (src/visualization/objects.ts; Test hält beides synchron). */
export const ILLUSTRATIONS = [
  'office', 'sheet', 'clipboard', 'warehouse', 'box', 'stacks', 'folder', 'data', 'gears', 'book',
  'review', 'finish', 'credit', 'payment', 'coin', 'account', 'statement', 'transfer', 'chart',
  'decision', 'customer', 'quote', 'order', 'truck', 'invoice', 'combined', 'bank', 'seller',
  'buyer', 'accountant', 'inventory', 'supplier', 'machine', 'product', 'material', 'open', 'lens',
] as const;
export type IllustrationName = (typeof ILLUSTRATIONS)[number];

export interface TextBlock { type: 'text'; text: string }
export interface HeadingBlock { type: 'heading'; text: string; level?: 3 | 4 }
export interface StepsBlock { type: 'steps'; title?: string; items: { text: string; detail?: string }[] }
export interface ChecklistBlock { type: 'checklist'; title?: string; items: string[] }
export interface TableBlock { type: 'table'; title?: string; columns: string[]; rows: string[][]; caption?: string }
export interface PostingLine { account: string; debit?: string; credit?: string; note?: string }
export interface PostingBlock {
  type: 'posting';
  title?: string;
  /** Bedingung, unter der diese Buchung entsteht (Einrichtung, Variante). */
  condition?: string;
  lines: PostingLine[];
  note?: string;
}
export interface CalloutBlock { type: 'callout'; kind: CalloutKind; title?: string; text: string }
export interface TroubleshootItem {
  message: string;
  /** false = sinngemäß; Wortlaut je Version/Sprache verschieden. */
  exact?: boolean;
  cause: string;
  solution: string;
}
export interface TroubleshootBlock { type: 'troubleshoot'; title?: string; items: TroubleshootItem[] }
export interface DetailsBlock { type: 'details'; summary: string; blocks: KnowledgeBlock[] }
export interface DiagramNode { id: string; label: string; kind?: DiagramNodeKind; detail?: string }
export interface DiagramEdge { from: string; to: string; label?: string }
export interface DiagramBlock {
  type: 'diagram';
  variant: DiagramVariant;
  title?: string;
  caption?: string;
  nodes: DiagramNode[];
  edges: DiagramEdge[];
}
export interface IllustrationBlock { type: 'illustration'; name: IllustrationName; caption?: string }
export interface DefinitionsBlock { type: 'definitions'; title?: string; items: { term: string; text: string }[] }
export interface LinkItem {
  label: string;
  /** Prozess-ID (Katalog). */
  process?: string;
  /** Knoten-ID; ohne `process` im selben Prozess. */
  step?: string;
  /** Externe Quelle (nur https://learn.microsoft.com/). */
  url?: string;
  note?: string;
}
export interface LinksBlock { type: 'links'; title?: string; items: LinkItem[] }

export type KnowledgeBlock =
  | TextBlock | HeadingBlock | StepsBlock | ChecklistBlock | TableBlock | PostingBlock | CalloutBlock
  | TroubleshootBlock | DetailsBlock | DiagramBlock | IllustrationBlock | DefinitionsBlock | LinksBlock;
export type BlockType = KnowledgeBlock['type'];
export const BLOCK_TYPES: readonly BlockType[] = [
  'text', 'heading', 'steps', 'checklist', 'table', 'posting', 'callout', 'troubleshoot', 'details',
  'diagram', 'illustration', 'definitions', 'links',
];

export interface KnowledgeSection {
  /** Eindeutig je Artikel; dient Sprungmarken. */
  id: string;
  kind: SectionKind;
  title?: string;
  blocks: KnowledgeBlock[];
}

export interface KnowledgeSource { title: string; url: string }

export interface KnowledgeArticle {
  /** Ein bis zwei Sätze, erscheinen zuerst. */
  lead: string;
  /** Gültigkeitsrahmen: BC-Version, Lokalisierung, Einrichtungsabhängigkeit. */
  scope?: string;
  /** Datum der fachlichen Prüfung (YYYY-MM-DD). */
  reviewed?: string;
  sections: KnowledgeSection[];
  sources: KnowledgeSource[];
}
