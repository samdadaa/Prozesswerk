import type { ProcessDefinition, ProcessEdge } from '../core/types/index.ts';
import { advance, back, choose, compileProcess, pathTo, createInitialState, deriveView, fromSnapshot, jumpTo, reset, toSnapshot, type CompiledProcess } from './engine.ts';
import type { OpResult, StepTransition, WorkflowEvent, WorkflowSnapshot, WorkflowState, WorkflowView } from './types.ts';

export type WorkflowListener = (event: WorkflowEvent) => void;

export type CommandResult =
  | { readonly ok: true; readonly view: WorkflowView }
  | { readonly ok: false; readonly reason: string; /** Bei fehlender Entscheidung: die Auswahl. */ readonly choices?: readonly ProcessEdge[] };

/**
 * Zustandsbehafteter Wrapper um die reine Engine. Kennt weder DOM noch Host noch Animation:
 * Darstellung und Animation abonnieren `subscribe` und rendern `WorkflowEvent`s.
 */
export class WorkflowController {
  readonly #cp: CompiledProcess;
  #state: WorkflowState;
  #revision = 0;
  readonly #listeners = new Set<WorkflowListener>();
  #last: StepTransition;

  constructor(definition: ProcessDefinition, options: { scenarioId?: string | null } = {}) {
    this.#cp = compileProcess(definition);
    this.#state = createInitialState(this.#cp, options.scenarioId ?? null);
    this.#last = { kind: 'init', fromNodeId: null, toNodeId: definition.startNodeId, edgeId: null, revision: 0 };
  }

  get definition(): ProcessDefinition {
    return this.#cp.definition;
  }
  get view(): WorkflowView {
    return deriveView(this.#cp, this.#state);
  }
  get lastTransition(): StepTransition {
    return this.#last;
  }
  get snapshot(): WorkflowSnapshot {
    return toSnapshot(this.#state);
  }

  subscribe(listener: WorkflowListener): () => void {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }

  next(): CommandResult {
    const r = advance(this.#cp, this.#state);
    if (r.kind === 'completed') return { ok: false, reason: 'Der Prozess ist abgeschlossen.' };
    if (r.kind === 'needs-decision') return { ok: false, reason: 'Entscheidung erforderlich.', choices: r.choices };
    return this.#apply({ ok: true, state: r.state, transition: r.transition });
  }

  /** Wählt an der aktuellen Entscheidung eine Kante. Bei bereits gewähltem anderem Pfad wird der alte Zweig verworfen. */
  choose(edgeId: string): CommandResult {
    return this.#apply(choose(this.#cp, this.#state, edgeId));
  }

  back(): CommandResult {
    return this.#apply(back(this.#state));
  }

  goToStep(index: number): CommandResult {
    return this.#apply(jumpTo(this.#state, index));
  }

  /**
   * Springt zu einem beliebigen Schritt: bevorzugt im bereits begangenen Pfad, sonst über den kürzesten
   * Pfad vom Start (Entscheidungen werden dabei durch diesen Pfad festgelegt).
   */
  goToNode(nodeId: string): CommandResult {
    const trail = this.#state.trail;
    const known = trail.findIndex((s) => s.nodeId === nodeId);
    if (known >= 0) return this.goToStep(known);
    const edgeIds = pathTo(this.#cp, nodeId);
    if (!edgeIds) return { ok: false, reason: `Schritt "${nodeId}" ist vom Start aus nicht erreichbar.` };
    return this.restore({ processId: this.definition.id, scenarioId: this.#state.scenarioId, edgeIds, index: edgeIds.length });
  }

  /** Setzt auf den Start zurück; optional mit Szenario (null = ohne Vorgaben). */
  reset(scenarioId?: string | null): CommandResult {
    return this.#apply(reset(this.#cp, this.#state, scenarioId));
  }

  /** Stellt einen gespeicherten Zustand wieder her (z. B. aus Deep-Link). */
  restore(snapshot: WorkflowSnapshot): CommandResult {
    const state = fromSnapshot(this.#cp, snapshot);
    if (!state) return { ok: false, reason: 'Gespeicherter Zustand passt nicht zur Prozessdefinition.' };
    return this.#apply({
      ok: true,
      state,
      transition: { kind: 'jump', fromNodeId: this.#state.trail[this.#state.index]?.nodeId ?? null, toNodeId: state.trail[state.index]!.nodeId, edgeId: state.trail[state.index]!.viaEdgeId },
    });
  }

  #apply(r: OpResult): CommandResult {
    if (!r.ok) return { ok: false, reason: r.reason };
    this.#state = r.state;
    this.#last = { ...r.transition, revision: ++this.#revision };
    const event: WorkflowEvent = { view: this.view, transition: this.#last };
    for (const l of [...this.#listeners]) l(event);
    return { ok: true, view: event.view };
  }
}
