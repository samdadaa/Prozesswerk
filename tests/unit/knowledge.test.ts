import Ajv2020 from 'ajv/dist/2020.js';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { findLinks, isAllowedExternalUrl, parseInline, parseTarget } from '../../src/core/knowledge/inline.ts';
import { EmbeddedProcessSource, ProcessRepository } from '../../src/core/repository/index.ts';
import { ILLUSTRATIONS } from '../../src/core/types/knowledge.ts';
import type { ProcessCatalog, ProcessDefinition } from '../../src/core/types/process.ts';
import { validateProcess } from '../../src/core/validation/index.ts';
import { BUILD_SPEED, createSequencer, unitDuration } from '../../src/knowledge/sequencer.ts';
import { MAX_WIDTH, MIN_WIDTH, clampWidth } from '../../src/knowledge/settings.ts';
import { motifNames } from '../../src/visualization/objects.ts';
import { WorkflowController } from '../../src/workflows/controller.ts';
import { ROOT, fixtureProcess, fixtureProcessJson, mutate, readJson } from '../helpers.ts';

type D = { nodes: any[]; [k: string]: any };
const article = (over: Record<string, unknown> = {}) => ({
  lead: 'Kurz.',
  sections: [{ id: 's1', kind: 'background', blocks: [{ type: 'text', text: 'Text mit **fett** und [Weiter](step:a).' }] }],
  sources: [{ title: 'Doku', url: 'https://learn.microsoft.com/en-us/dynamics365/business-central/setup' }],
  ...over,
});
const withKnowledge = (k: unknown) => mutate<D>((d) => void (d.nodes[1].knowledge = k));
const codes = (input: unknown) => validateProcess(input).issues.filter((i) => i.severity === 'error').map((i) => i.code);
const block = (b: unknown) => withKnowledge(article({ sections: [{ id: 's1', kind: 'howto', blocks: [b] }] }));

describe('Inline-Syntax', () => {
  it('zerlegt fett, kursiv, Code und Links', () => {
    const t = parseInline('A **b** *c* `d` [e](process:x#y) f');
    expect(t.map((x) => x.kind)).toEqual(['text', 'strong', 'text', 'em', 'text', 'code', 'text', 'link', 'text']);
  });
  it('erlaubt nur definierte Linkziele', () => {
    expect(parseTarget('process:a')).toEqual({ type: 'process', processId: 'a' });
    expect(parseTarget('process:a#n1')).toEqual({ type: 'process', processId: 'a', stepId: 'n1' });
    expect(parseTarget('step:n1')).toEqual({ type: 'step', stepId: 'n1' });
    for (const bad of ['javascript:alert(1)', 'http://learn.microsoft.com/x', 'https://evil.example/x', 'https://learn.microsoft.com.evil.example/', 'https://user@learn.microsoft.com/x', 'data:text/html,x', '//learn.microsoft.com', 'process:1abc']) {
      expect(parseTarget(bad), bad).toBeNull();
    }
    expect(isAllowedExternalUrl('https://learn.microsoft.com/de-de/x')).toBe(true);
  });
  it('ungültige Links bleiben Text; findLinks meldet sie', () => {
    const t = parseInline('[x](javascript:alert(1))');
    expect(t.every((x) => x.kind === 'text')).toBe(true);
    expect(findLinks('[x](javascript:alert(1))')[0]?.target).toBeNull();
  });
  it('HTML bleibt Text (kein Markup)', () => {
    expect(parseInline('<img src=x onerror=alert(1)>').every((x) => x.kind === 'text')).toBe(true);
  });
});

describe('Wissensvalidierung', () => {
  it('Prozess ohne Wissen bleibt gültig (abwärtskompatibel)', () => {
    expect(validateProcess(fixtureProcessJson()).ok).toBe(true);
  });
  it('akzeptiert gültigen Artikel', () => {
    const r = validateProcess(withKnowledge(article()));
    expect(r.issues).toEqual([]);
    expect(r.value?.nodes[1]?.knowledge?.sections).toHaveLength(1);
  });
  it.each([
    ['unbekannter Blocktyp', block({ type: 'html', html: '<b>' }), 'unknown-block-type'],
    ['Buchung mit beiden Seiten', block({ type: 'posting', lines: [{ account: 'A', debit: '1', credit: '1' }, { account: 'B', credit: '1' }] }), 'posting-side'],
    ['Buchung ohne Soll', block({ type: 'posting', lines: [{ account: 'A', credit: '1' }, { account: 'B', credit: '1' }] }), 'posting-balance'],
    ['Tabellenzeile falsche Breite', block({ type: 'table', columns: ['a', 'b'], rows: [['x']] }), 'row-width'],
    ['Diagramm mit unbekanntem Knoten', block({ type: 'diagram', variant: 'flow', nodes: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }], edges: [{ from: 'a', to: 'zz' }] }), 'dangling-diagram-edge'],
    ['Baum: unbeschriftete Verzweigung', block({ type: 'diagram', variant: 'tree', nodes: [{ id: 'a', label: 'A', kind: 'decision' }, { id: 'b', label: 'B' }, { id: 'c', label: 'C' }], edges: [{ from: 'a', to: 'b', label: 'ja' }, { from: 'a', to: 'c' }] }), 'tree-branch-label'],
    ['Baum: Verzweigung ohne Entscheidung', block({ type: 'diagram', variant: 'tree', nodes: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }, { id: 'c', label: 'C' }], edges: [{ from: 'a', to: 'b', label: 'x' }, { from: 'a', to: 'c', label: 'y' }] }), 'tree-branch'],
    ['Details zu tief verschachtelt', block({ type: 'details', summary: 'a', blocks: [{ type: 'details', summary: 'b', blocks: [{ type: 'details', summary: 'c', blocks: [{ type: 'text', text: 'x' }] }] }] }), 'details-depth'],
    ['Quelle nicht Microsoft Learn', withKnowledge(article({ sources: [{ title: 'x', url: 'https://example.com/a' }] })), 'invalid-url'],
    ['externer Link nicht Microsoft Learn', block({ type: 'links', items: [{ label: 'x', url: 'https://example.com' }] }), 'invalid-url'],
    ['Link ohne Ziel', block({ type: 'links', items: [{ label: 'x' }] }), 'empty-link'],
    ['unbekannte Illustration', block({ type: 'illustration', name: 'nope' }), 'invalid-value'],
    ['Ungültiges Linkziel im Text', block({ type: 'text', text: '[x](javascript:alert(1))' }), 'invalid-link-target'],
    ['Link auf unbekannten Schritt', block({ type: 'text', text: '[x](step:gibtesnicht)' }), 'unknown-step-link'],
    ['doppelte Abschnitts-ID', withKnowledge(article({ sections: [{ id: 's', kind: 'howto', blocks: [{ type: 'text', text: 'a' }] }, { id: 's', kind: 'example', blocks: [{ type: 'text', text: 'b' }] }] })), 'duplicate-section-id'],
    ['unbekannte Abschnittsart', withKnowledge(article({ sections: [{ id: 's', kind: 'zzz', blocks: [{ type: 'text', text: 'a' }] }] })), 'invalid-value'],
    ['unbekannte Eigenschaft im Artikel', withKnowledge(article({ extra: 1 })), 'unknown-property'],
    ['ungültiges Prüfdatum', withKnowledge(article({ reviewed: '18.12.2026' })), 'invalid-date'],
    ['Artikel ohne Quellen', withKnowledge(article({ sources: [] })), 'too-few-items'],
  ])('erkennt: %s', (_n, data, code) => {
    expect(codes(data)).toContain(code);
  });
});

describe('JSON Schema (Wissen) stimmt mit Laufzeitvalidierung überein', () => {
  const ajv = new Ajv2020({ allErrors: true, strict: true });
  const validate = ajv.compile(readJson(join(ROOT, 'data', 'schema', 'process.schema.json')) as object);
  const ok = withKnowledge(article());
  it('akzeptiert gültigen Artikel', () => expect(validate(ok), JSON.stringify(validate.errors)).toBe(true));
  it.each([
    ['unbekannter Blocktyp', block({ type: 'html', html: 'x' })],
    ['Tabelle ohne Zeilen', block({ type: 'table', columns: ['a', 'b'], rows: [] })],
    ['Quelle fremd', withKnowledge(article({ sources: [{ title: 'x', url: 'https://example.com' }] }))],
    ['Abschnittsart unbekannt', withKnowledge(article({ sections: [{ id: 's', kind: 'zzz', blocks: [{ type: 'text', text: 'a' }] }] }))],
    ['Illustration unbekannt', block({ type: 'illustration', name: 'nope' })],
    ['zusätzliche Eigenschaft im Block', block({ type: 'text', text: 'a', onclick: 'x' })],
  ])('beide lehnen ab: %s', (_n, data) => {
    expect(validate(data)).toBe(false);
    expect(validateProcess(data).ok).toBe(false);
  });
  it('Illustrationsliste entspricht den vorhandenen Motiven', () => {
    for (const name of ILLUSTRATIONS) expect(motifNames, name).toContain(name);
  });
});

describe('Referenzprozesse (Wissensartikel)', () => {
  const root = join(ROOT, 'data');
  const catalog = readJson(join(root, 'catalog/catalog.json')) as ProcessCatalog;
  const load = (id: string) => readJson(join(root, catalog.processes.find((p) => p.processId === id)!.definition)) as ProcessDefinition;
  const refs = ['sales-quote-to-cash', 'sales-direct-invoice', 'setup-company'];

  it.each(refs)('%s: jeder Schritt hat einen Artikel mit Quellen und Gültigkeitsangabe', (id) => {
    const def = load(id);
    expect(validateProcess(def).issues.filter((i) => i.severity === 'error')).toEqual([]);
    for (const n of def.nodes) {
      expect(n.knowledge, `${id}/${n.id}`).toBeTruthy();
      expect(n.knowledge!.sources.length, `${id}/${n.id}`).toBeGreaterThan(0);
      expect(n.knowledge!.scope, `${id}/${n.id}`).toBeTruthy();
      // Prüfdatum nur dort verlangt, wo die fachliche Redaktionsprüfung stattgefunden hat.
      if (id !== 'setup-company') expect(n.knowledge!.reviewed, `${id}/${n.id}`).toBeTruthy();
    }
  });
  it('Beträge in Buchungsbeispielen sind ausgeglichen (Soll = Haben)', () => {
    const num = (s?: string) => (s ? Number(s.replace(/\./g, '').replace(',', '.').replace(/[^\d.]/g, '')) : 0);
    let checked = 0;
    for (const id of refs) {
      for (const n of load(id).nodes) {
        for (const s of n.knowledge?.sections ?? []) {
          for (const b of s.blocks) {
            if (b.type !== 'posting') continue;
            const debit = b.lines.reduce((a, l) => a + num(l.debit), 0);
            const credit = b.lines.reduce((a, l) => a + num(l.credit), 0);
            expect(debit, `${id}/${n.id}/${b.title}`).toBeCloseTo(credit, 2);
            checked++;
          }
        }
      }
    }
    expect(checked).toBeGreaterThan(4);
  });
  it('prozessübergreifende Verweise werden gegen den Katalog geprüft', async () => {
    const a = load('sales-quote-to-cash');
    const files: Record<string, unknown> = {
      'catalog/catalog.json': { schemaVersion: 1, language: 'de', processes: [{ processId: a.id, name: 'x', category: 'c', summary: 's', tags: [], definition: 'p/a.json' }] },
      'p/a.json': a,
    };
    const r = await new ProcessRepository(new EmbeddedProcessSource(files)).validateAll();
    expect(r.ok).toBe(false); // Verweise auf andere Prozesse existieren in diesem Mini-Katalog nicht
    expect(r.errors[0]?.issues.some((i) => i.code === 'unknown-process-link')).toBe(true);
  });
});

describe('Workflow: goToNode (interne Verknüpfungen)', () => {
  it('springt zu beliebigem erreichbaren Schritt über kürzesten Pfad', () => {
    const wf = new WorkflowController(fixtureProcess());
    expect(wf.goToNode('join').ok).toBe(true);
    expect(wf.view.currentNode.id).toBe('join');
    expect(wf.view.pathNodeIds.length).toBeGreaterThan(3);
    expect(wf.goToNode('a').ok).toBe(true); // im begangenen Pfad
    expect(wf.view.currentNode.id).toBe('a');
    expect(wf.goToNode('gibtesnicht').ok).toBe(false);
  });
});

describe('Aufbau-Sequencer', () => {
  afterEach(() => vi.useRealTimers());
  const units = (n: number) => {
    const shown: number[] = [];
    return { shown, list: Array.from({ length: n }, (_, i) => ({ duration: 100, show: () => void shown.push(i) })) };
  };
  it('zeigt Einheiten nacheinander und endet im Zustand done', () => {
    vi.useFakeTimers();
    const u = units(3);
    const s = createSequencer(u.list);
    s.start(false);
    expect(u.shown).toEqual([0]);
    vi.advanceTimersByTime(Math.ceil(100 / BUILD_SPEED));
    expect(u.shown).toEqual([0, 1]);
    vi.advanceTimersByTime(100);
    expect(u.shown).toEqual([0, 1, 2]);
    expect(s.state).toBe('done');
  });
  it('Pause hält an, Resume setzt fort', () => {
    vi.useFakeTimers();
    const u = units(3);
    const s = createSequencer(u.list);
    s.start(false);
    s.pause();
    vi.advanceTimersByTime(1000);
    expect(u.shown).toEqual([0]);
    expect(s.state).toBe('paused');
    s.resume();
    vi.advanceTimersByTime(250);
    expect(u.shown).toEqual([0, 1, 2]);
  });
  it('Überspringen zeigt sofort alles; Animation aus (instant) ebenfalls', () => {
    vi.useFakeTimers();
    const u = units(4);
    const s = createSequencer(u.list);
    s.start(false);
    s.skip();
    expect(u.shown).toEqual([0, 1, 2, 3]);
    expect(s.state).toBe('done');
    const v = units(2);
    createSequencer(v.list).start(true);
    expect(v.shown).toEqual([0, 1]);
    expect(vi.getTimerCount()).toBe(0);
  });
  it('Tempo verkürzt die Wartezeit; destroy stoppt Timer', () => {
    vi.useFakeTimers();
    const u = units(3);
    const s = createSequencer(u.list, () => 2);
    s.start(false);
    vi.advanceTimersByTime(20);
    expect(u.shown).toEqual([0, 1]);
    s.destroy();
    expect(vi.getTimerCount()).toBe(0);
  });
  it('baut etwa dreimal so schnell auf wie zuvor', () => {
    expect(BUILD_SPEED).toBe(3);
    vi.useFakeTimers();
    const u = units(2);
    createSequencer(u.list).start(false);
    vi.advanceTimersByTime(30);
    expect(u.shown).toEqual([0]); // vorher: 100 ms je Einheit
    vi.advanceTimersByTime(10);
    expect(u.shown).toEqual([0, 1]);
  });
  it('nach destroy bleibt jeder Aufruf wirkungslos (kein Nachlaufen alter Aufbauten)', () => {
    vi.useFakeTimers();
    const u = units(3);
    const s = createSequencer(u.list);
    s.start(false);
    s.pause();
    s.destroy();
    s.resume();
    s.skip();
    s.start(false);
    vi.advanceTimersByTime(5000);
    expect(u.shown).toEqual([0]);
    expect(vi.getTimerCount()).toBe(0);
  });
  it('leere Liste endet sofort; Dauer ist gedeckelt', () => {
    expect(createSequencer([]).start(false)).toBeUndefined();
    expect(unitDuration(10_000, 10_000)).toBeLessThanOrEqual(2800);
  });
});

describe('Breite des Wissensbereichs', () => {
  it('wird begrenzt', () => {
    expect(clampWidth(10)).toBe(MIN_WIDTH);
    expect(clampWidth(5000)).toBe(MAX_WIDTH);
    expect(clampWidth(500, 400)).toBe(400);
    expect(clampWidth(Number.NaN)).toBeGreaterThanOrEqual(MIN_WIDTH);
  });
});
