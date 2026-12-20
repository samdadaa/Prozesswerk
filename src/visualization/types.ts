import type { ProcessDefinition } from '../core/types/index.ts';
import type { StepTransition, WorkflowView } from '../workflows/types.ts';

/**
 * Schnittstelle zwischen Workflow-Zustand und Darstellung.
 * Der Renderer zeichnet nur; er verändert keinen Workflow-Zustand selbst,
 * sondern meldet Nutzerabsichten über `RendererCallbacks`.
 */
export interface RendererCallbacks {
  /** Nutzer wählt einen beliebigen Schritt aus (jederzeit möglich, unabhängig vom Wiedergabefortschritt). */
  onNodeActivate?(nodeId: string): void;
  /** Nutzer wählt an einer Abzweigung eine Kante. */
  onEdgeChoose?(edgeId: string): void;
}

export interface RendererOptions {
  /** Reduzierte Bewegung angefordert (System oder Host). */
  reducedMotion: boolean;
  callbacks: RendererCallbacks;
}

/**
 * Wiedergabefortschritt, getrennt vom ausgewählten Schritt (`view.currentNode`).
 * Ohne Angabe gelten alle Knoten des begangenen Pfades vor dem aktuellen als abgespielt.
 */
export interface RenderProgress {
  readonly played: ReadonlySet<string>;
  /** Vom Benutzer gezielt angeklickter Schritt (blaue Markierung); null bei automatischer Wiedergabe. */
  readonly selected?: string | null;
}

export interface RendererHandle {
  /** Neue Sicht rendern. `transition` ist gesetzt, wenn sie aus einem Zustandswechsel stammt. */
  update(view: WorkflowView, transition?: StepTransition, progress?: RenderProgress): void;
  /** Container-Größe hat sich geändert (Host-Resize). */
  resize(width: number, height: number): void;
  setReducedMotion(reduced: boolean): void;
  destroy(): void;
}

export interface WorkflowRenderer {
  readonly id: string;
  mount(container: HTMLElement, definition: ProcessDefinition, options: RendererOptions): RendererHandle;
}
