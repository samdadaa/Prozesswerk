import type { ProcessDefinition, ProcessEdge, ProcessNode } from '../core/types/index.ts';
import type {
  AdvanceResult,
  OpResult,
  StepTransition,
  TrailStep,
  WorkflowSnapshot,
  WorkflowState,
  WorkflowStatus,
  WorkflowView,
} from './types.ts';

/** Indizierte Prozessdefinition; einmal pro Definition erzeugt. */
export interface CompiledProcess {
  readonly definition: ProcessDefinition;
  readonly nodes: ReadonlyMap<string, ProcessNode>;
  readonly edges: ReadonlyMap<string, ProcessEdge>;
  readonly outgoing: ReadonlyMap<string, readonly ProcessEdge[]>;
}

type Move = Omit<StepTransition, 'revision'>;

export function compileProcess(definition: ProcessDefinition): CompiledProcess {
  const nodes = new Map(definition.nodes.map((n) => [n.id, n]));
  const edges = new Map(definition.edges.map((e) => [e.id, e]));
  const outgoing = new Map<string, ProcessEdge[]>();
  for (const e of definition.edges) {
    const list = outgoing.get(e.from);
    if (list) list.push(e);
    else outgoing.set(e.from, [e]);
  }
  return { definition, nodes, edges, outgoing };
}

function nodeOf(cp: CompiledProcess, id: string): ProcessNode {
  const n = cp.nodes.get(id);
  if (!n) throw new Error(`Unbekannter Knoten "${id}" – Definition nicht validiert?`);
  return n;
}

const outOf = (cp: CompiledProcess, nodeId: string): readonly ProcessEdge[] => cp.outgoing.get(nodeId) ?? [];

export function currentStep(state: WorkflowState): TrailStep {
  const s = state.trail[state.index];
  if (!s) throw new Error('Ungültiger Workflow-Zustand: index außerhalb des Trails.');
  return s;
}

export function createInitialState(cp: CompiledProcess, scenarioId: string | null = null): WorkflowState {
  if (scenarioId !== null && !cp.definition.scenarios?.some((s) => s.id === scenarioId)) {
    throw new Error(`Unbekanntes Szenario "${scenarioId}".`);
  }
  return { processId: cp.definition.id, trail: [{ nodeId: cp.definition.startNodeId, viaEdgeId: null }], index: 0, scenarioId };
}

function scenarioChoice(cp: CompiledProcess, state: WorkflowState, nodeId: string): ProcessEdge | undefined {
  if (!state.scenarioId) return undefined;
  const edgeId = cp.definition.scenarios?.find((s) => s.id === state.scenarioId)?.decisions[nodeId];
  return edgeId ? cp.edges.get(edgeId) : undefined;
}

export function getStatus(cp: CompiledProcess, state: WorkflowState): WorkflowStatus {
  const outs = outOf(cp, currentStep(state).nodeId);
  if (outs.length === 0) return 'completed';
  if (state.index < state.trail.length - 1) return 'in-progress';
  return outs.length > 1 && !scenarioChoice(cp, state, currentStep(state).nodeId) ? 'awaiting-decision' : 'in-progress';
}

function stepTo(state: WorkflowState, edge: ProcessEdge): { state: WorkflowState; move: Move } {
  const from = currentStep(state);
  const next = state.trail[state.index + 1];
  // Entspricht der Schritt dem bereits begangenen Pfad (Redo), Trail behalten; sonst Zukunft verwerfen.
  const keepFuture = next !== undefined && next.viaEdgeId === edge.id;
  const trail = keepFuture ? state.trail : [...state.trail.slice(0, state.index + 1), { nodeId: edge.to, viaEdgeId: edge.id }];
  return {
    state: { ...state, trail, index: state.index + 1 },
    move: { kind: 'forward', fromNodeId: from.nodeId, toNodeId: edge.to, edgeId: edge.id },
  };
}

/** „Nächster Schritt“: Redo, einzige Kante oder Szenariovorgabe; sonst Entscheidung nötig. */
export function advance(cp: CompiledProcess, state: WorkflowState): AdvanceResult {
  const here = currentStep(state).nodeId;
  const redo = state.trail[state.index + 1];
  if (redo?.viaEdgeId) {
    const edge = cp.edges.get(redo.viaEdgeId);
    if (edge) return toMoved(stepTo(state, edge));
  }
  const outs = outOf(cp, here);
  if (outs.length === 0) return { kind: 'completed' };
  const only = outs.length === 1 ? outs[0] : scenarioChoice(cp, state, here);
  if (!only) return { kind: 'needs-decision', choices: outs };
  return toMoved(stepTo(state, only));
}

function toMoved(r: { state: WorkflowState; move: Move }): AdvanceResult {
  return { kind: 'moved', state: r.state, transition: r.move };
}

/** Wählt an der aktuellen Entscheidung eine ausgehende Kante und geht sie. */
export function choose(cp: CompiledProcess, state: WorkflowState, edgeId: string): OpResult {
  const here = currentStep(state).nodeId;
  const edge = outOf(cp, here).find((e) => e.id === edgeId);
  if (!edge) return { ok: false, reason: `Kante "${edgeId}" geht nicht vom aktuellen Schritt "${here}" aus.` };
  const r = stepTo(state, edge);
  return { ok: true, state: r.state, transition: r.move };
}

export function back(state: WorkflowState): OpResult {
  if (state.index === 0) return { ok: false, reason: 'Bereits am Start.' };
  const from = currentStep(state);
  const to = state.trail[state.index - 1]!;
  return {
    ok: true,
    state: { ...state, index: state.index - 1 },
    transition: { kind: 'back', fromNodeId: from.nodeId, toNodeId: to.nodeId, edgeId: from.viaEdgeId },
  };
}

/** Springt zu einer Position im bereits begangenen Pfad (inkl. Redo-Bereich). */
export function jumpTo(state: WorkflowState, index: number): OpResult {
  if (!Number.isInteger(index) || index < 0 || index >= state.trail.length) return { ok: false, reason: `Schrittindex ${index} liegt außerhalb des Pfades.` };
  const from = currentStep(state);
  const to = state.trail[index]!;
  return {
    ok: true,
    state: { ...state, index },
    transition: { kind: 'jump', fromNodeId: from.nodeId, toNodeId: to.nodeId, edgeId: to.viaEdgeId },
  };
}

export function reset(cp: CompiledProcess, state: WorkflowState, scenarioId: string | null = state.scenarioId): OpResult {
  if (scenarioId !== null && !cp.definition.scenarios?.some((s) => s.id === scenarioId)) return { ok: false, reason: `Unbekanntes Szenario "${scenarioId}".` };
  return {
    ok: true,
    state: createInitialState(cp, scenarioId),
    transition: { kind: 'reset', fromNodeId: currentStep(state).nodeId, toNodeId: cp.definition.startNodeId, edgeId: null },
  };
}

export function deriveView(cp: CompiledProcess, state: WorkflowState): WorkflowView {
  const step = currentStep(state);
  const choices = outOf(cp, step.nodeId);
  const status = getStatus(cp, state);
  const upTo = state.trail.slice(0, state.index + 1);
  const future = state.trail.slice(state.index + 1);
  const chosen = state.trail[state.index + 1]?.viaEdgeId ?? null;
  const isBranch = choices.length > 1;
  return {
    processId: state.processId,
    status,
    currentNode: nodeOf(cp, step.nodeId),
    stepIndex: state.index,
    stepCount: state.trail.length,
    pathNodeIds: upTo.map((s) => s.nodeId),
    takenEdgeIds: upTo.flatMap((s) => (s.viaEdgeId ? [s.viaEdgeId] : [])),
    futureEdgeIds: future.flatMap((s) => (s.viaEdgeId ? [s.viaEdgeId] : [])),
    choices,
    chosenEdgeId: isBranch ? chosen : null,
    defaultEdgeId: isBranch ? (choices.find((e) => e.isDefault)?.id ?? null) : null,
    canNext: status !== 'completed' && status !== 'awaiting-decision',
    canBack: state.index > 0,
    scenarioId: state.scenarioId,
  };
}

export function toSnapshot(state: WorkflowState): WorkflowSnapshot {
  return {
    processId: state.processId,
    scenarioId: state.scenarioId,
    edgeIds: state.trail.flatMap((s) => (s.viaEdgeId ? [s.viaEdgeId] : [])),
    index: state.index,
  };
}

/** Rekonstruiert und prüft einen Zustand gegen die Definition; liefert null bei ungültigen Daten. */
export function fromSnapshot(cp: CompiledProcess, snap: WorkflowSnapshot): WorkflowState | null {
  if (snap.processId !== cp.definition.id) return null;
  let state: WorkflowState;
  try {
    state = createInitialState(cp, snap.scenarioId);
  } catch {
    return null;
  }
  for (const edgeId of snap.edgeIds) {
    const r = choose(cp, state, edgeId);
    if (!r.ok) return null;
    state = r.state;
  }
  const j = jumpTo(state, snap.index);
  return j.ok ? j.state : null;
}

/** Kürzester Kantenpfad vom Start zum Knoten (ohne Rückkanten); null, wenn nicht erreichbar. */
export function pathTo(cp: CompiledProcess, nodeId: string): string[] | null {
  const start = cp.definition.startNodeId;
  if (!cp.nodes.has(nodeId)) return null;
  const prev = new Map<string, { from: string; edgeId: string }>();
  const queue = [start];
  const seen = new Set([start]);
  while (queue.length) {
    const id = queue.shift()!;
    if (id === nodeId) break;
    for (const e of outOf(cp, id)) {
      if (e.loop || seen.has(e.to)) continue;
      seen.add(e.to);
      prev.set(e.to, { from: id, edgeId: e.id });
      queue.push(e.to);
    }
  }
  if (!seen.has(nodeId)) return null;
  const edges: string[] = [];
  for (let at = nodeId; at !== start; ) {
    const p = prev.get(at)!;
    edges.unshift(p.edgeId);
    at = p.from;
  }
  return edges;
}
