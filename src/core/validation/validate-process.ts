import type {
  EffectKind,
  NodeType,
  ProcessDefinition,
  ProcessEdge,
  ProcessEffect,
  ProcessNode,
  ProcessScenario,
} from '../types/index.ts';
import { EFFECT_KINDS, NODE_TYPES } from '../types/index.ts';
import {
  Collector,
  checkUnknownKeys,
  isObject,
  join,
  optBoolean,
  optString,
  optStringArray,
  reqId,
  reqSchemaVersion,
  reqString,
  type Json,
} from './guards.ts';
import { hasErrors, type ValidationResult } from './issues.ts';
import { collectKnowledgeTargets, parseKnowledge } from './validate-knowledge.ts';

const DEF_KEYS = ['$schema', 'schemaVersion', 'id', 'version', 'language', 'title', 'summary', 'module', 'startNodeId', 'nodes', 'edges', 'scenarios'];
const NODE_KEYS = ['id', 'type', 'title', 'description', 'actor', 'bcPage', 'document', 'prerequisites', 'effects', 'notes', 'layout', 'knowledge'];
const EDGE_KEYS = ['id', 'from', 'to', 'label', 'condition', 'isDefault', 'loop'];
const SCENARIO_KEYS = ['id', 'title', 'description', 'decisions'];

function parseNode(c: Collector, raw: unknown, path: string): ProcessNode | undefined {
  if (!isObject(raw)) {
    c.error('invalid-type', path, 'Knoten muss ein Objekt sein.');
    return undefined;
  }
  checkUnknownKeys(c, raw, NODE_KEYS, path);
  const id = reqId(c, raw, 'id', path);
  const title = reqString(c, raw, 'title', path);
  const description = reqString(c, raw, 'description', path);
  let type: NodeType | undefined;
  if (typeof raw.type === 'string' && (NODE_TYPES as readonly string[]).includes(raw.type)) type = raw.type as NodeType;
  else c.error('invalid-node-type', join(path, 'type'), `type muss einer von ${NODE_TYPES.join(', ')} sein.`);

  const node: Partial<ProcessNode> = {};
  const actor = optString(c, raw, 'actor', path);
  const bcPage = optString(c, raw, 'bcPage', path);
  const document = optString(c, raw, 'document', path);
  const prerequisites = optStringArray(c, raw, 'prerequisites', path);
  const notes = optStringArray(c, raw, 'notes', path);
  if (actor !== undefined) node.actor = actor;
  if (bcPage !== undefined) node.bcPage = bcPage;
  if (document !== undefined) node.document = document;
  if (prerequisites !== undefined) node.prerequisites = prerequisites;
  if (notes !== undefined) node.notes = notes;

  if (raw.effects !== undefined) {
    if (!Array.isArray(raw.effects)) c.error('invalid-type', join(path, 'effects'), '"effects" muss eine Liste sein.');
    else {
      const effects: ProcessEffect[] = [];
      raw.effects.forEach((e: unknown, i) => {
        const p = join(join(path, 'effects'), i);
        if (!isObject(e)) return c.error('invalid-type', p, 'Effekt muss ein Objekt sein.');
        checkUnknownKeys(c, e, ['kind', 'text'], p);
        const text = reqString(c, e, 'text', p);
        const eff: Partial<ProcessEffect> = {};
        if (e.kind !== undefined) {
          if (typeof e.kind === 'string' && (EFFECT_KINDS as readonly string[]).includes(e.kind)) eff.kind = e.kind as EffectKind;
          else c.error('invalid-effect-kind', join(p, 'kind'), `kind muss einer von ${EFFECT_KINDS.join(', ')} sein.`);
        }
        if (text !== undefined) effects.push({ ...eff, text });
      });
      node.effects = effects;
    }
  }
  if (raw.layout !== undefined) {
    const l = raw.layout;
    if (isObject(l) && typeof l.x === 'number' && typeof l.y === 'number' && Number.isFinite(l.x) && Number.isFinite(l.y)) {
      checkUnknownKeys(c, l, ['x', 'y'], join(path, 'layout'));
      node.layout = { x: l.x, y: l.y };
    } else c.error('invalid-type', join(path, 'layout'), 'layout muss {x, y} mit endlichen Zahlen sein.');
  }
  if (raw.knowledge !== undefined) {
    const k = parseKnowledge(c, raw.knowledge, join(path, 'knowledge'));
    if (k) node.knowledge = k;
  }
  if (id === undefined || title === undefined || description === undefined || type === undefined) return undefined;
  return { ...node, id, type, title, description };
}

function parseEdge(c: Collector, raw: unknown, path: string): ProcessEdge | undefined {
  if (!isObject(raw)) {
    c.error('invalid-type', path, 'Kante muss ein Objekt sein.');
    return undefined;
  }
  checkUnknownKeys(c, raw, EDGE_KEYS, path);
  const id = reqId(c, raw, 'id', path);
  const from = reqId(c, raw, 'from', path);
  const to = reqId(c, raw, 'to', path);
  const label = optString(c, raw, 'label', path);
  const condition = optString(c, raw, 'condition', path);
  const isDefault = optBoolean(c, raw, 'isDefault', path);
  const loop = optBoolean(c, raw, 'loop', path);
  if (id === undefined || from === undefined || to === undefined) return undefined;
  const edge: ProcessEdge = { id, from, to };
  if (label !== undefined) edge.label = label;
  if (condition !== undefined) edge.condition = condition;
  if (isDefault !== undefined) edge.isDefault = isDefault;
  if (loop !== undefined) edge.loop = loop;
  return edge;
}

function parseScenario(c: Collector, raw: unknown, path: string): ProcessScenario | undefined {
  if (!isObject(raw)) {
    c.error('invalid-type', path, 'Szenario muss ein Objekt sein.');
    return undefined;
  }
  checkUnknownKeys(c, raw, SCENARIO_KEYS, path);
  const id = reqId(c, raw, 'id', path);
  const title = reqString(c, raw, 'title', path);
  const description = reqString(c, raw, 'description', path);
  const decisions: Record<string, string> = {};
  if (!isObject(raw.decisions)) c.error('invalid-type', join(path, 'decisions'), '"decisions" muss ein Objekt (Knoten-ID -> Kanten-ID) sein.');
  else {
    for (const [k, v] of Object.entries(raw.decisions)) {
      if (typeof v !== 'string') c.error('invalid-type', join(join(path, 'decisions'), k), 'Wert muss eine Kanten-ID (Text) sein.');
      else decisions[k] = v;
    }
  }
  if (id === undefined || title === undefined || description === undefined) return undefined;
  return { id, title, description, decisions };
}

/** Semantische Konsistenzregeln (docs/PROCESS-MODEL.md). Erwartet strukturell gültige Teile. */
function checkSemantics(c: Collector, def: ProcessDefinition): void {
  const nodeById = new Map<string, ProcessNode>();
  def.nodes.forEach((n, i) => {
    if (nodeById.has(n.id)) c.error('duplicate-node-id', `nodes[${i}].id`, `Knoten-ID "${n.id}" ist nicht eindeutig.`);
    else nodeById.set(n.id, n);
  });
  const edgeById = new Map<string, ProcessEdge>();
  def.edges.forEach((e, i) => {
    if (edgeById.has(e.id)) c.error('duplicate-edge-id', `edges[${i}].id`, `Kanten-ID "${e.id}" ist nicht eindeutig.`);
    else edgeById.set(e.id, e);
    if (!nodeById.has(e.from)) c.error('dangling-edge', `edges[${i}].from`, `Kante "${e.id}" referenziert unbekannten Knoten "${e.from}".`);
    if (!nodeById.has(e.to)) c.error('dangling-edge', `edges[${i}].to`, `Kante "${e.id}" referenziert unbekannten Knoten "${e.to}".`);
  });

  // Start
  const start = nodeById.get(def.startNodeId);
  if (!start) c.error('invalid-start', 'startNodeId', `startNodeId "${def.startNodeId}" verweist auf keinen Knoten.`);
  else if (start.type !== 'start') c.error('invalid-start', 'startNodeId', `Startknoten "${start.id}" hat type "${start.type}", erwartet "start".`);
  const starts = def.nodes.filter((n) => n.type === 'start');
  if (starts.length > 1) c.error('multiple-starts', 'nodes', 'Es darf genau einen Knoten vom Typ "start" geben.');

  const out = new Map<string, ProcessEdge[]>();
  const inc = new Map<string, ProcessEdge[]>();
  for (const e of def.edges) {
    if (!nodeById.has(e.from) || !nodeById.has(e.to)) continue;
    (out.get(e.from) ?? out.set(e.from, []).get(e.from)!).push(e);
    (inc.get(e.to) ?? inc.set(e.to, []).get(e.to)!).push(e);
  }

  // Typregeln und Abzweigungen
  def.nodes.forEach((n, i) => {
    const outs = out.get(n.id) ?? [];
    const ins = inc.get(n.id) ?? [];
    const p = `nodes[${i}]`;
    if (n.type === 'end' && outs.length > 0) c.error('end-has-outgoing', p, `Endknoten "${n.id}" darf keine ausgehenden Kanten haben.`);
    if (n.type === 'start' && ins.length > 0) c.error('start-has-incoming', p, `Startknoten "${n.id}" darf keine eingehenden Kanten haben.`);
    if (n.type !== 'end' && outs.length === 0) c.error('dead-end', p, `Knoten "${n.id}" ist kein Ende, hat aber keine ausgehende Kante.`);
    if (outs.length > 1 && n.type !== 'decision') c.error('branch-without-decision', p, `Knoten "${n.id}" hat ${outs.length} ausgehende Kanten, ist aber keine Entscheidung.`);
    if (n.type === 'decision' && outs.length < 2) c.error('decision-needs-branches', p, `Entscheidung "${n.id}" braucht mindestens zwei ausgehende Kanten.`);
    if (outs.length > 1) {
      for (const e of outs) {
        if (!e.label) c.error('unlabeled-branch', `edges[${def.edges.indexOf(e)}]`, `Abzweigung "${e.id}" an "${n.id}" braucht eine Beschriftung (label).`);
      }
      const labels = outs.map((e) => e.label).filter((l): l is string => !!l);
      if (new Set(labels).size !== labels.length) c.error('duplicate-branch-label', p, `Ausgehende Kanten von "${n.id}" haben nicht eindeutige Beschriftungen.`);
      if (outs.filter((e) => e.isDefault).length > 1) c.error('multiple-defaults', p, `Entscheidung "${n.id}" hat mehr als eine Standardkante.`);
    } else if (outs.some((e) => e.isDefault)) {
      c.warn('default-without-branch', p, `isDefault an "${n.id}" ist ohne Abzweigung wirkungslos.`);
    }
  });

  // Erreichbarkeit
  if (start) {
    const seen = new Set<string>([start.id]);
    const stack = [start.id];
    while (stack.length) {
      for (const e of out.get(stack.pop()!) ?? []) {
        if (seen.has(e.to)) continue;
        seen.add(e.to);
        stack.push(e.to);
      }
    }
    def.nodes.forEach((n, i) => {
      if (!seen.has(n.id)) c.error('unreachable-node', `nodes[${i}]`, `Knoten "${n.id}" ist vom Start aus nicht erreichbar (isoliert?).`);
    });
    if (!def.nodes.some((n) => n.type === 'end' && seen.has(n.id))) c.error('no-reachable-end', 'nodes', 'Kein Endknoten vom Start aus erreichbar.');

    // Co-Erreichbarkeit: von jedem erreichbaren Knoten muss ein Ende erreichbar sein (sonst Endlosschleife)
    const canEnd = new Set<string>(def.nodes.filter((n) => n.type === 'end').map((n) => n.id));
    let changed = true;
    while (changed) {
      changed = false;
      for (const e of def.edges) {
        if (!canEnd.has(e.to) || canEnd.has(e.from) || !nodeById.has(e.from)) continue;
        canEnd.add(e.from);
        changed = true;
      }
    }
    def.nodes.forEach((n, i) => {
      if (seen.has(n.id) && !canEnd.has(n.id)) c.error('cannot-reach-end', `nodes[${i}]`, `Von Knoten "${n.id}" ist kein Ende erreichbar.`);
    });

    // Schleifen: Rückkanten per DFS; nur mit loop:true erlaubt
    const state = new Map<string, 1 | 2>();
    const visit = (id: string): void => {
      state.set(id, 1);
      for (const e of out.get(id) ?? []) {
        const s = state.get(e.to);
        if (s === 1 && !e.loop) c.error('unmarked-loop', `edges[${def.edges.indexOf(e)}]`, `Kante "${e.id}" schließt eine Schleife und muss bewusst mit loop:true markiert sein.`);
        else if (s === undefined) visit(e.to);
      }
      state.set(id, 2);
    };
    visit(start.id);
  }
  // Wissensartikel: Linkziele im selben Prozess prüfen (Prozessübergreifendes prüft die Repository-Gesamtvalidierung)
  def.nodes.forEach((n, i) => {
    if (!n.knowledge) return;
    for (const { path, target } of collectKnowledgeTargets(n.knowledge, `nodes[${i}].knowledge`, c)) {
      const own = target.type === 'step' ? target.stepId : target.type === 'process' && target.processId === def.id ? target.stepId : undefined;
      if (own && !nodeById.has(own)) c.error('unknown-step-link', path, `Verweis auf unbekannten Schritt "${own}" in Prozess "${def.id}".`);
    }
  });

  // Szenarien
  const scIds = new Set<string>();
  def.scenarios?.forEach((s, i) => {
    const p = `scenarios[${i}]`;
    if (scIds.has(s.id)) c.error('duplicate-scenario-id', `${p}.id`, `Szenario-ID "${s.id}" ist nicht eindeutig.`);
    scIds.add(s.id);
    for (const [nodeId, edgeId] of Object.entries(s.decisions)) {
      const n = nodeById.get(nodeId);
      const e = edgeById.get(edgeId);
      const dp = `${p}.decisions.${nodeId}`;
      if (!n) c.error('scenario-unknown-node', dp, `Szenario "${s.id}": unbekannter Knoten "${nodeId}".`);
      else if (n.type !== 'decision') c.error('scenario-not-decision', dp, `Szenario "${s.id}": "${nodeId}" ist keine Entscheidung.`);
      if (!e) c.error('scenario-unknown-edge', dp, `Szenario "${s.id}": unbekannte Kante "${edgeId}".`);
      else if (n && e.from !== n.id) c.error('scenario-edge-mismatch', dp, `Szenario "${s.id}": Kante "${edgeId}" geht nicht von "${nodeId}" aus.`);
    }
  });
}

/** Validiert unbekannte Daten (z. B. geparstes JSON) gegen den Prozessvertrag v1. */
export function validateProcess(input: unknown): ValidationResult<ProcessDefinition> {
  const c = new Collector();
  if (!isObject(input)) {
    c.error('invalid-type', '', 'Prozessdefinition muss ein Objekt sein.');
    return { ok: false, issues: c.issues };
  }
  const raw: Json = input;
  checkUnknownKeys(c, raw, DEF_KEYS, '');
  reqSchemaVersion(c, raw, '');
  const id = reqId(c, raw, 'id', '');
  const version = reqString(c, raw, 'version', '');
  const language = reqString(c, raw, 'language', '');
  const title = reqString(c, raw, 'title', '');
  const summary = reqString(c, raw, 'summary', '');
  const module = reqString(c, raw, 'module', '');
  const startNodeId = reqId(c, raw, 'startNodeId', '');

  const nodes: ProcessNode[] = [];
  if (!Array.isArray(raw.nodes) || raw.nodes.length === 0) c.error('invalid-type', 'nodes', '"nodes" muss eine nicht leere Liste sein.');
  else raw.nodes.forEach((n: unknown, i) => { const p = parseNode(c, n, `nodes[${i}]`); if (p) nodes.push(p); });
  const edges: ProcessEdge[] = [];
  if (!Array.isArray(raw.edges)) c.error('invalid-type', 'edges', '"edges" muss eine Liste sein.');
  else raw.edges.forEach((e: unknown, i) => { const p = parseEdge(c, e, `edges[${i}]`); if (p) edges.push(p); });
  let scenarios: ProcessScenario[] | undefined;
  if (raw.scenarios !== undefined) {
    scenarios = [];
    if (!Array.isArray(raw.scenarios)) c.error('invalid-type', 'scenarios', '"scenarios" muss eine Liste sein.');
    else raw.scenarios.forEach((s: unknown, i) => { const p = parseScenario(c, s, `scenarios[${i}]`); if (p) scenarios!.push(p); });
  }

  // Semantik nur, wenn Struktur vollständig (sonst Folgefehler)
  const structurallyOk =
    !hasErrors(c.issues) && id && version && language && title && summary && module && startNodeId;
  if (structurallyOk) {
    const def: ProcessDefinition = { schemaVersion: 1, id, version, language, title, summary, module, startNodeId, nodes, edges };
    if (scenarios) def.scenarios = scenarios;
    checkSemantics(c, def);
    if (!hasErrors(c.issues)) return { ok: true, value: def, issues: c.issues };
  }
  return { ok: false, issues: c.issues };
}
