import { describe, expect, it } from 'vitest';
import { advance, back, choose, compileProcess, createInitialState, deriveView, fromSnapshot, jumpTo, reset, toSnapshot } from '../../src/workflows/engine.ts';
import { WorkflowController } from '../../src/workflows/controller.ts';
import { fixtureProcess } from '../helpers.ts';

const path = (c: WorkflowController) => c.view.pathNodeIds.join('>');

describe('Workflow-Engine (rein, ohne DOM/Host/Animation)', () => {
  const cp = compileProcess(fixtureProcess());

  it('startet am Startknoten', () => {
    const v = deriveView(cp, createInitialState(cp));
    expect(v.currentNode.id).toBe('start');
    expect(v.status).toBe('in-progress');
    expect(v.canBack).toBe(false);
    expect(v.canNext).toBe(true);
  });

  it('läuft linear bis zur Entscheidung und verlangt dort eine Wahl', () => {
    let s = createInitialState(cp);
    for (let i = 0; i < 2; i++) {
      const r = advance(cp, s);
      expect(r.kind).toBe('moved');
      if (r.kind === 'moved') s = r.state;
    }
    const v = deriveView(cp, s);
    expect(v.currentNode.id).toBe('choose');
    expect(v.status).toBe('awaiting-decision');
    expect(v.canNext).toBe(false);
    expect(v.choices.map((e) => e.id)).toEqual(['e3', 'e4']);
    expect(v.defaultEdgeId).toBe('e3');
    expect(advance(cp, s).kind).toBe('needs-decision');
  });

  it('choose lehnt fremde Kanten ab', () => {
    const s = createInitialState(cp);
    expect(choose(cp, s, 'e3').ok).toBe(false);
    expect(choose(cp, s, 'nope').ok).toBe(false);
  });

  it('back am Start ist wirkungslos, jumpTo prüft Grenzen', () => {
    const s = createInitialState(cp);
    expect(back(s).ok).toBe(false);
    expect(jumpTo(s, 5).ok).toBe(false);
    expect(jumpTo(s, -1).ok).toBe(false);
    expect(jumpTo(s, 0.5).ok).toBe(false);
  });

  it('reset mit unbekanntem Szenario schlägt fehl', () => {
    expect(reset(cp, createInitialState(cp), 'nope').ok).toBe(false);
    expect(() => createInitialState(cp, 'nope')).toThrow();
  });
});

describe('WorkflowController', () => {
  const make = (scenarioId?: string) => new WorkflowController(fixtureProcess(), scenarioId ? { scenarioId } : {});

  it('Pfad X bis zum Ende; danach ist next nicht mehr möglich', () => {
    const c = make();
    c.next();
    c.next();
    expect(c.next().ok).toBe(false); // Entscheidung nötig
    expect(c.choose('e3').ok).toBe(true);
    c.next();
    c.next();
    expect(path(c)).toBe('start>a>choose>x>join>end');
    expect(c.view.status).toBe('completed');
    const r = c.next();
    expect(r.ok).toBe(false);
    expect(c.view.canNext).toBe(false);
  });

  it('Pfad Y nimmt die andere Abzweigung', () => {
    const c = make();
    c.next(); c.next();
    c.choose('e4');
    expect(path(c)).toBe('start>a>choose>y');
    expect(c.view.takenEdgeIds).toEqual(['e1', 'e2', 'e4']);
  });

  it('Zurück/Weiter: Redo folgt dem bereits gewählten Zweig ohne neue Entscheidung', () => {
    const c = make();
    c.next(); c.next(); c.choose('e4');
    c.back();
    expect(c.view.currentNode.id).toBe('choose');
    expect(c.view.status).toBe('in-progress');
    expect(c.view.chosenEdgeId).toBe('e4');
    expect(c.view.futureEdgeIds).toEqual(['e4']);
    expect(c.next().ok).toBe(true);
    expect(c.view.currentNode.id).toBe('y');
  });

  it('Anderen Zweig nach Zurück wählen verwirft den alten Pfad', () => {
    const c = make();
    c.next(); c.next(); c.choose('e4'); c.next();
    c.back(); c.back();
    expect(c.view.currentNode.id).toBe('choose');
    c.choose('e3');
    expect(path(c)).toBe('start>a>choose>x');
    expect(c.view.futureEdgeIds).toEqual([]);
    expect(c.view.stepCount).toBe(4);
  });

  it('Reset geht an den Start; Zurück am Start schlägt fehl', () => {
    const c = make();
    c.next(); c.next();
    expect(c.reset().ok).toBe(true);
    expect(c.view.currentNode.id).toBe('start');
    expect(c.view.stepCount).toBe(1);
    expect(c.back().ok).toBe(false);
  });

  it('Szenario entscheidet automatisch, Nutzer kann dennoch abweichen', () => {
    const c = make('via-y');
    c.next(); c.next();
    expect(c.view.status).toBe('in-progress');
    expect(c.next().ok).toBe(true);
    expect(c.view.currentNode.id).toBe('y');
    expect(() => make('unbekannt')).toThrow();
  });

  it('goToStep springt im begangenen Pfad (auch vorwärts im Redo-Bereich)', () => {
    const c = make();
    c.next(); c.next(); c.choose('e3'); c.next();
    c.goToStep(1);
    expect(c.view.currentNode.id).toBe('a');
    c.goToStep(4);
    expect(c.view.currentNode.id).toBe('join');
    expect(c.goToStep(99).ok).toBe(false);
  });

  it('Transitionen: monoton steigende Revision, passende Kanten (Animation-Sync)', () => {
    const c = make();
    const seen: Array<[string, number, string | null]> = [];
    c.subscribe((e) => seen.push([e.transition.kind, e.transition.revision, e.transition.edgeId]));
    c.next(); c.next(); c.choose('e4'); c.back(); c.reset();
    expect(seen).toEqual([
      ['forward', 1, 'e1'],
      ['forward', 2, 'e2'],
      ['forward', 3, 'e4'],
      ['back', 4, 'e4'],
      ['reset', 5, null],
    ]);
    expect(c.lastTransition.revision).toBe(5);
  });

  it('Fehlgeschlagene Befehle ändern nichts und benachrichtigen nicht', () => {
    const c = make();
    let n = 0;
    c.subscribe(() => n++);
    c.back(); c.choose('nope'); c.goToStep(7);
    expect(n).toBe(0);
    expect(c.lastTransition.revision).toBe(0);
  });

  it('Unsubscribe funktioniert; Listener-Fehler-freie Mehrfachabos', () => {
    const c = make();
    let a = 0, b = 0;
    const off = c.subscribe(() => a++);
    c.subscribe(() => b++);
    c.next(); off(); c.next();
    expect([a, b]).toEqual([1, 2]);
  });

  it('Deterministisch: gleiche Befehlsfolge ergibt gleichen Zustand', () => {
    const run = () => { const c = make(); c.next(); c.next(); c.choose('e4'); c.next(); c.back(); return JSON.stringify(c.snapshot) + JSON.stringify(c.view); };
    expect(run()).toBe(run());
  });

  it('Snapshot-Roundtrip und Ablehnung ungültiger Snapshots', () => {
    const c = make();
    c.next(); c.next(); c.choose('e4'); c.next(); c.back();
    const snap = c.snapshot;
    const d = make();
    expect(d.restore(snap).ok).toBe(true);
    expect(d.view).toEqual(c.view);
    expect(d.restore({ ...snap, edgeIds: ['e9'] }).ok).toBe(false);
    expect(d.restore({ ...snap, index: 99 }).ok).toBe(false);
    expect(d.restore({ ...snap, processId: 'anderer' }).ok).toBe(false);
    const cp = compileProcess(fixtureProcess());
    expect(fromSnapshot(cp, toSnapshot({ processId: 'fixture-branching', trail: [{ nodeId: 'start', viaEdgeId: null }], index: 0, scenarioId: null }))).not.toBeNull();
  });

  it('Schleifen (loop) werden unterstützt: Trail wächst, Pfad bleibt nachvollziehbar', () => {
    const def = fixtureProcess();
    const looped = structuredClone(def);
    looped.nodes.find((n) => n.id === 'join')!.type = 'decision';
    looped.edges.find((e) => e.id === 'e7')!.label = 'Fertig';
    looped.edges.push({ id: 'again', from: 'join', to: 'a', label: 'Nochmal', loop: true });
    const c = new WorkflowController(looped);
    c.next(); c.next(); c.choose('e3'); c.next();
    expect(c.view.currentNode.id).toBe('join');
    c.choose('again');
    expect(path(c)).toBe('start>a>choose>x>join>a');
    c.next();
    expect(c.view.currentNode.id).toBe('choose');
    expect(c.view.pathNodeIds.filter((id) => id === 'choose')).toHaveLength(2);
  });
});
