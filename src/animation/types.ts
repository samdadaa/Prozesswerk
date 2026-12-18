import type { StepTransition, WorkflowView } from '../workflows/types.ts';

/**
 * Animationsschnittstelle. Die Engine/der Workflow-Zustand wartet nie auf Animationen:
 * Zustand ist sofort gültig, Animation folgt ihm. Neue Transitions (höhere `revision`)
 * müssen laufende Animationen unterbrechen oder in den Endzustand springen lassen.
 */
export interface AnimationController {
  /** Spielt einen Übergang ab. Resolves bei Ende ODER Abbruch – nie rejecten wegen Abbruch. */
  animate(transition: StepTransition, view: WorkflowView): Promise<void>;
  /** Bricht laufende Animationen ab und springt in den Endzustand. */
  cancel(): void;
  setSpeed(factor: number): void;
  setReducedMotion(reduced: boolean): void;
  destroy(): void;
}

export type PlaybackState = 'idle' | 'playing' | 'paused';

/** Automatische Wiedergabe über die Schritte (Play/Pause); Umsetzung in Phase 2. */
export interface PlaybackController {
  readonly state: PlaybackState;
  play(): void;
  pause(): void;
  stop(): void;
  setSpeed(factor: number): void;
  subscribe(listener: (state: PlaybackState) => void): () => void;
}

/** Wirkungslose Implementierung: erfüllt den Vertrag ohne Bewegung (auch Test-Double). */
export class NoopAnimationController implements AnimationController {
  speed = 1;
  reducedMotion = false;
  animate(): Promise<void> {
    return Promise.resolve();
  }
  cancel(): void {}
  setSpeed(factor: number): void {
    this.speed = factor;
  }
  setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
  }
  destroy(): void {}
}
