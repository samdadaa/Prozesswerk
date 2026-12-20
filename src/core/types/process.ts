import type { KnowledgeArticle } from './knowledge.ts';

/**
 * Prozessdatenvertrag v1 (siehe docs/PROCESS-MODEL.md und data/schema/*.json).
 * Reine Datentypen: unabhängig von Darstellung, Host und Diagrammbibliothek.
 */

export const SCHEMA_VERSION = 1 as const;

export const NODE_TYPES = ['start', 'task', 'decision', 'document', 'posting', 'end'] as const;
export type NodeType = (typeof NODE_TYPES)[number];

export const EFFECT_KINDS = [
  'document',
  'customerLedger',
  'vendorLedger',
  'generalLedger',
  'itemLedger',
  'other',
] as const;
export type EffectKind = (typeof EFFECT_KINDS)[number];

export interface ProcessEffect {
  kind?: EffectKind;
  text: string;
}

export interface LayoutHint {
  x: number;
  y: number;
}

export interface ProcessNode {
  id: string;
  type: NodeType;
  title: string;
  description: string;
  actor?: string;
  bcPage?: string;
  document?: string;
  prerequisites?: string[];
  effects?: ProcessEffect[];
  notes?: string[];
  /** Optionaler Layout-Hinweis; Renderer dürfen ihn ignorieren. */
  layout?: LayoutHint;
  /** Optionaler Wissensartikel zum Schritt (abwärtskompatible Erweiterung, siehe docs/KNOWLEDGE.md). */
  knowledge?: KnowledgeArticle;
}

export interface ProcessEdge {
  id: string;
  from: string;
  to: string;
  /** Beschriftung; an Abzweigungen (mehrere ausgehende Kanten) Pflicht. */
  label?: string;
  /** Fachliche Bedingung als Text (keine ausführbare Logik). */
  condition?: string;
  /** Vorauswahl, falls der Nutzer nicht entscheidet. Höchstens eine je Knoten. */
  isDefault?: boolean;
  /** Bewusst modellierte Schleife (Rücksprung zu einem früheren Knoten). */
  loop?: boolean;
}

export interface ProcessScenario {
  id: string;
  title: string;
  description: string;
  /** Entscheidungsvorgaben: Knoten-ID (Entscheidung) -> Kanten-ID. */
  decisions: Record<string, string>;
}

export interface ProcessDefinition {
  schemaVersion: typeof SCHEMA_VERSION;
  id: string;
  /** Inhaltliche Version der Definition (frei, z. B. "1.0.0"). */
  version: string;
  /** Sprache aller Texte (BCP-47, zunächst "de"). */
  language: string;
  title: string;
  summary: string;
  module: string;
  startNodeId: string;
  nodes: ProcessNode[];
  edges: ProcessEdge[];
  scenarios?: ProcessScenario[];
}

export interface CatalogEntry {
  processId: string;
  name: string;
  category: string;
  summary: string;
  tags: string[];
  /** Relativer Pfad zur Prozessdefinition, bezogen auf die Datenwurzel (data/), z. B. "processes/sales/order-to-cash.json". */
  definition: string;
}

export interface ProcessCatalog {
  schemaVersion: typeof SCHEMA_VERSION;
  language: string;
  processes: CatalogEntry[];
}
