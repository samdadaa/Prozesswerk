import type { ProcessDefinition, ProcessEdge, ProcessNode } from '../core/types/index.ts';

/** Ein Schritt des begangenen Pfades; viaEdgeId = null nur beim Startknoten. */
export interface TrailStep {
  readonly nodeId: string;
  readonly viaEdgeId: string | null;
}

/** Unveränderlicher Workflow-Zustand. Alles Weitere wird daraus abgeleitet. */
export interface WorkflowState {
  readonly processId: string;
  /** Begangener (und per Zurück wieder zurückholbarer) Pfad. */
  readonly trail: readonly TrailStep[];
  /** Position im Trail = aktueller Schritt. */
  readonly index: number;
  readonly scenarioId: string | null;
}

export type WorkflowStatus = 'in-progress' | 'awaiting-decision' | 'completed';

export type TransitionKind = 'init' | 'forward' | 'back' | 'jump' | 'reset';

/** Beschreibt den letzten Zustandswechsel; Basis für synchronisierte Animation. */
export interface StepTransition {
  readonly kind: TransitionKind;
  readonly fromNodeId: string | null;
  readonly toNodeId: string;
  /** Beim Vorwärtsschritt die durchlaufene Kante, beim Zurück die zurückgegangene Kante. */
  readonly edgeId: string | null;
  /** Monoton steigend je Controller; erlaubt Verwerfen veralteter Animationen. */
  readonly revision: number;
}

/** Abgeleitete, darstellungsneutrale Sicht auf den Zustand. */
export interface WorkflowView {
  readonly processId: string;
  readonly status: WorkflowStatus;
  readonly currentNode: ProcessNode;
  readonly stepIndex: number;
  readonly stepCount: number;
  /** Knoten bis einschließlich aktuellem Schritt (Reihenfolge des Pfades, ggf. mit Wiederholungen). */
  readonly pathNodeIds: readonly string[];
  /** Durchlaufene Kanten bis zum aktuellen Schritt. */
  readonly takenEdgeIds: readonly string[];
  /** Per Zurück verlassene, wiederholbare Kanten (Redo). */
  readonly futureEdgeIds: readonly string[];
  /** Ausgehende Kanten des aktuellen Knotens (bei Entscheidungen die Auswahl). */
  readonly choices: readonly ProcessEdge[];
  /** Kante, die der aktuelle Pfad an diesem Entscheidungsknoten bereits gewählt hat. */
  readonly chosenEdgeId: string | null;
  /** Als Standard markierte Kante an der aktuellen Entscheidung. */
  readonly defaultEdgeId: string | null;
  readonly canNext: boolean;
  readonly canBack: boolean;
  readonly scenarioId: string | null;
}

export type AdvanceResult =
  | { readonly kind: 'moved'; readonly state: WorkflowState; readonly transition: Omit<StepTransition, 'revision'> }
  | { readonly kind: 'needs-decision'; readonly choices: readonly ProcessEdge[] }
  | { readonly kind: 'completed' };

export type OpResult =
  | { readonly ok: true; readonly state: WorkflowState; readonly transition: Omit<StepTransition, 'revision'> }
  | { readonly ok: false; readonly reason: string };

/** Serialisierbarer Zustand für Deep-Links und Host-Persistenz. */
export interface WorkflowSnapshot {
  readonly processId: string;
  readonly scenarioId: string | null;
  /** Kanten-IDs des Pfades ab Start. */
  readonly edgeIds: readonly string[];
  readonly index: number;
}

export interface WorkflowEvent {
  readonly view: WorkflowView;
  readonly transition: StepTransition;
}

export type { ProcessDefinition };
