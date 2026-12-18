import type { ProcessDefinition } from '../core/types/index.ts';
import type { StepTransition, WorkflowView } from '../workflows/types.ts';

/**
 * Schnittstelle zwischen Workflow-Zustand und Darstellung.
 * Der Renderer zeichnet nur; er verändert keinen Workflow-Zustand selbst,
 * sondern meldet Nutzerabsichten über `RendererCallbacks`.
 */
export interface RendererCallbacks {
  /** Nutzer aktiviert einen Knoten (z. B. Sprung zu einem bereits begangenen Schritt). */
  onNodeActivate?(nodeId: string): void;
  /** Nutzer wählt an einer Abzweigung eine Kante. */
  onEdgeChoose?(edgeId: string): void;
}

export interface RendererOptions {
  /** Reduzierte Bewegung angefordert (System oder Host). */
  reducedMotion: boolean;
  callbacks: RendererCallbacks;
}

export interface RendererHandle {
  /** Neue Sicht rendern. `transition` ist gesetzt, wenn sie aus einem Zustandswechsel stammt. */
  update(view: WorkflowView, transition?: StepTransition): void;
  /** Container-Größe hat sich geändert (Host-Resize). */
  resize(width: number, height: number): void;
  setReducedMotion(reduced: boolean): void;
  destroy(): void;
}

export interface WorkflowRenderer {
  readonly id: string;
  mount(container: HTMLElement, definition: ProcessDefinition, options: RendererOptions): RendererHandle;
}
