import { motif, cargo } from '../../src/visualization/story.ts';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { playback } from '../../src/animation/playback.ts';
import { WorkflowController } from '../../src/workflows/controller.ts';
import { layout } from '../../src/visualization/layout.ts';
import type { ProcessCatalog, ProcessDefinition } from '../../src/core/types/process.ts';
import { ROOT, fixtureProcess, readJson } from '../helpers.ts';

describe('Wiedergabe', () => {
  afterEach(() => { vi.useRealTimers(); });
  it('plant bei Tempowechsel nur einmal und wartet auf eine Entscheidung', () => {
    vi.useFakeTimers();
    const wf = new WorkflowController(fixtureProcess());
    const player = playback(wf);
    player.play();
    player.setSpeed(2);
    vi.advanceTimersByTime(1800);
    expect(wf.view.currentNode.id).toBe('a');
    player.pause();
    vi.advanceTimersByTime(10000);
    expect(wf.view.currentNode.id).toBe('a');
    player.play();
    vi.runAllTimers();
    expect(wf.view.status).toBe('awaiting-decision');
    expect(player.state).toBe('paused');
    wf.choose('e3');
    player.play();
    player.stop();
    expect(vi.getTimerCount()).toBe(0);
  });
});

const root = join(ROOT, 'data');
const catalog = readJson(join(root, 'catalog/catalog.json')) as ProcessCatalog;
const definitions = catalog.processes.map(c => readJson(join(root, c.definition)) as ProcessDefinition);
it('alle Katalogprozesse erhalten getrennte Positionen und vollständige Kanten', () => {
  for (const def of definitions) {
    for (const compact of [false, true]) {
      const graph = layout(def, compact);
      const positions = def.nodes.map(n => JSON.stringify(graph.points.get(n.id)));
      expect(new Set(positions).size, def.id).toBe(def.nodes.length);
      expect(graph.paths.size).toBe(def.edges.length);
    }
  }
});

it.each([
  ['sales-quote-to-cash', 'n4,n5', 'n6', 'n7'],
  ['purchase-order-to-payment', 'n3,n4', 'n5', 'n6'],
  ['finance-customer-payment', 'n4,end', 'n5,partial', 'n3'],
])('%s führt beide Szenarien zum richtigen Ergebnis', (id, first, second, shared) => {
  const def = definitions.find(d => d.id === id)!;
  for (const [index, path] of [first, second].entries()) {
    const wf = new WorkflowController(def, { scenarioId: def.scenarios![index]!.id });
    for (let n = 0; wf.view.canNext && n < def.nodes.length; n++) wf.next();
    expect(wf.view.status).toBe('completed');
    expect(wf.view.pathNodeIds.join(',')).toContain(path);
    expect(wf.view.pathNodeIds).toContain(shared);
    if (def.module === 'finance') expect(wf.view.currentNode.description).toContain(index ? 'ergibt 400 €' : 'ergibt 0 €');
  }
});

it('liefert für alle Stationen Motive und für alle Pfade einen Transport', () => {
  const transfers = new Set<string>();
  for (const def of definitions) {
    const scenes = new Map(def.nodes.map(node => [node.id, motif(def, node)]));
    for (const edge of def.edges) {
      transfers.add(cargo(scenes.get(edge.from)!, scenes.get(edge.to)!));
    }
    expect(new Set(scenes.values()).size, def.id).toBeGreaterThanOrEqual(3);
  }
  expect([...transfers].sort()).toEqual(['box','coin','data','sheet']);
});
