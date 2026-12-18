import Ajv2020 from 'ajv/dist/2020.js';
import { describe, expect, it } from 'vitest';
import { validateCatalog, validateProcess } from '../../src/core/validation/index.ts';
import { FIXTURE_DATA, ROOT, fixtureProcessJson, listJsonFiles, mutate, readJson } from '../helpers.ts';
import { join } from 'node:path';

type D = { nodes: any[]; edges: any[]; scenarios?: any[]; [k: string]: any };
const codes = (input: unknown): string[] => validateProcess(input).issues.filter((i) => i.severity === 'error').map((i) => i.code);

describe('validateProcess – gültige Daten', () => {
  it('akzeptiert die Test-Fixture mit Abzweigung', () => {
    const r = validateProcess(fixtureProcessJson());
    expect(r.issues).toEqual([]);
    expect(r.ok).toBe(true);
    expect(r.value?.nodes).toHaveLength(7);
  });

  it('akzeptiert bewusst markierte Schleifen', () => {
    const d = mutate<D>((d) => {
      d.edges.push({ id: 'back', from: 'join', to: 'a', label: 'Nochmal', loop: true });
      d.edges.find((e) => e.id === 'e7')!.label = 'Fertig';
      d.nodes.find((n) => n.id === 'join')!.type = 'decision';
    });
    expect(codes(d)).toEqual([]);
  });
});

describe('validateProcess – fehlerhafte Daten', () => {
  it.each([
    ['doppelte Knoten-ID', (d: D) => void (d.nodes[1].id = 'start'), 'duplicate-node-id'],
    ['doppelte Kanten-ID', (d: D) => void (d.edges[1].id = 'e1'), 'duplicate-edge-id'],
    ['Kante auf unbekannten Knoten (to)', (d: D) => void (d.edges[0].to = 'nope'), 'dangling-edge'],
    ['Kante von unbekanntem Knoten (from)', (d: D) => void (d.edges[0].from = 'nope'), 'dangling-edge'],
    ['unbekannter Startpunkt', (d: D) => void (d.startNodeId = 'ghost'), 'invalid-start'],
    ['Startpunkt nicht vom Typ start', (d: D) => void (d.startNodeId = 'a'), 'invalid-start'],
    ['ungültige ID', (d: D) => void (d.nodes[1].id = '1 bad id'), 'invalid-id'],
    ['unbekannter Knotentyp', (d: D) => void (d.nodes[1].type = 'magic'), 'invalid-node-type'],
    ['unbeschriftete Abzweigung', (d: D) => void delete d.edges[3].label, 'unlabeled-branch'],
    ['Abzweigung an Nicht-Entscheidung', (d: D) => void (d.nodes[2].type = 'task'), 'branch-without-decision'],
    ['Entscheidung ohne Zweige', (d: D) => void (d.nodes[1].type = 'decision'), 'decision-needs-branches'],
    ['unerreichbarer/isolierter Knoten', (d: D) => void d.nodes.push({ id: 'island', type: 'task', title: 'x', description: 'y' }), 'unreachable-node'],
    ['Sackgasse ohne Ende', (d: D) => void (d.edges = d.edges.filter((e) => e.id !== 'e7')), 'dead-end'],
    ['kein erreichbares Ende', (d: D) => void (d.nodes[6].type = 'task'), 'dead-end'],
    ['nicht markierte Schleife', (d: D) => void d.edges.push({ id: 'back', from: 'join', to: 'a', label: 'z' }), 'unmarked-loop'],
    ['Endknoten mit Ausgang', (d: D) => void d.edges.push({ id: 'x1', from: 'end', to: 'a' }), 'end-has-outgoing'],
    ['Szenario mit unbekannter Kante', (d: D) => void (d.scenarios![0].decisions.choose = 'zzz'), 'scenario-unknown-edge'],
    ['Szenario mit fremder Kante', (d: D) => void (d.scenarios![0].decisions.choose = 'e1'), 'scenario-edge-mismatch'],
    ['unbekannte Eigenschaft', (d: D) => void (d.nodes[0].foo = 1), 'unknown-property'],
    ['falsche schemaVersion', (d: D) => void (d.schemaVersion = 2), 'unsupported-schema-version'],
    ['fehlendes Pflichtfeld', (d: D) => void delete d.title, 'missing-property'],
  ])('erkennt: %s', (_name, change, code) => {
    expect(codes(mutate<D>(change))).toContain(code);
  });

  it('Endlosschleife ohne Ausgang wird erkannt', () => {
    const d = mutate<D>((d) => {
      d.edges = d.edges.filter((e) => e.id !== 'e7');
      d.edges.push({ id: 'loop1', from: 'join', to: 'a', loop: true });
    });
    expect(codes(d)).toContain('cannot-reach-end');
  });

  it.each([null, 42, 'text', [], {}])('lehnt Nicht-Prozess %j ab, ohne zu werfen', (v) => {
    expect(validateProcess(v).ok).toBe(false);
  });
});

describe('validateCatalog', () => {
  const cat = () => readJson(join(FIXTURE_DATA, 'catalog', 'catalog.json')) as any;
  it('akzeptiert Fixture-Katalog und leeren Katalog', () => {
    expect(validateCatalog(cat()).ok).toBe(true);
    expect(validateCatalog({ schemaVersion: 1, language: 'de', processes: [] }).ok).toBe(true);
  });
  it.each([
    ['doppelte processId', (c: any) => c.processes.push({ ...c.processes[0] }), 'duplicate-process-id'],
    ['absoluter Pfad', (c: any) => (c.processes[0].definition = '/etc/x.json'), 'invalid-definition-path'],
    ['Pfad mit ..', (c: any) => (c.processes[0].definition = '../x.json'), 'invalid-definition-path'],
    ['URL als Pfad', (c: any) => (c.processes[0].definition = 'https://evil.example/x.json'), 'invalid-definition-path'],
    ['Nicht-JSON-Pfad', (c: any) => (c.processes[0].definition = 'x.js'), 'invalid-definition-path'],
    ['ungültige ID', (c: any) => (c.processes[0].processId = '!'), 'invalid-id'],
    ['fehlende tags', (c: any) => delete c.processes[0].tags, 'missing-property'],
  ])('erkennt: %s', (_n, change, code) => {
    const c = cat();
    change(c);
    expect(validateCatalog(c).issues.map((i) => i.code)).toContain(code);
  });
});

describe('JSON Schema stimmt mit der Laufzeitvalidierung überein', () => {
  const ajv = new Ajv2020({ allErrors: true, strict: true });
  const procSchema = readJson(join(ROOT, 'data', 'schema', 'process.schema.json')) as object;
  const catSchema = readJson(join(ROOT, 'data', 'schema', 'catalog.schema.json')) as object;
  const procValidate = ajv.compile(procSchema);
  const catValidate = ajv.compile(catSchema);

  it('Schemas sind selbst gültig und akzeptieren Fixture + Katalog', () => {
    expect(procValidate(fixtureProcessJson())).toBe(true);
    expect(catValidate(readJson(join(FIXTURE_DATA, 'catalog', 'catalog.json')))).toBe(true);
  });

  it('alle Dateien unter data/ erfüllen Schema UND Laufzeitvalidierung', () => {
    const catalogDir = join(ROOT, 'data', 'catalog');
    const nestedProcesses = new Set(listJsonFiles(join(catalogDir, 'processes')));
    for (const f of listJsonFiles(catalogDir)) {
      if (nestedProcesses.has(f)) continue;
      const j = readJson(f);
      expect(catValidate(j), f).toBe(true);
      expect(validateCatalog(j).ok, f).toBe(true);
    }
    for (const f of [...nestedProcesses, ...listJsonFiles(join(ROOT, 'data', 'processes'))]) {
      const j = readJson(f);
      expect(procValidate(j), f).toBe(true);
      expect(validateProcess(j).ok, f).toBe(true);
    }
  });

  // Strukturfehler müssen von BEIDEN erkannt werden (Semantik prüft nur die Laufzeit).
  it.each([
    ['unbekannte Eigenschaft', (d: D) => void (d.nodes[0].foo = 1)],
    ['unbekannter Knotentyp', (d: D) => void (d.nodes[1].type = 'magic')],
    ['ungültige ID', (d: D) => void (d.nodes[1].id = '1 bad')],
    ['fehlendes Pflichtfeld', (d: D) => void delete d.title],
    ['falsche schemaVersion', (d: D) => void (d.schemaVersion = 2)],
    ['leere Knotenliste', (d: D) => void (d.nodes = [])],
  ])('Struktur: %s', (_n, change) => {
    const d = mutate<D>(change);
    expect(procValidate(d)).toBe(false);
    expect(validateProcess(d).ok).toBe(false);
  });

  it.each(['/etc/x.json', '../x.json', 'a/../x.json', 'https://x.example/a.json', 'a\\b.json', 'x.js'])('Katalogpfad %s wird von beiden abgelehnt', (p) => {
    const c = readJson(join(FIXTURE_DATA, 'catalog', 'catalog.json')) as any;
    c.processes[0].definition = p;
    expect(catValidate(c)).toBe(false);
    expect(validateCatalog(c).ok).toBe(false);
  });
});
