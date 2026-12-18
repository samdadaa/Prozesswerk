import { describe, expect, it, vi } from 'vitest';
import { EmbeddedProcessSource, FetchProcessSource, ProcessDataError, ProcessRepository } from '../../src/core/repository/index.ts';
import { fixtureProcessJson, fixtureSource, mutate } from '../helpers.ts';

const catalog = (definition = 'processes/fixture-branching.process.json', processId = 'fixture-branching') => ({
  schemaVersion: 1,
  language: 'de',
  processes: [{ processId, name: 'n', category: 'c', summary: 's', tags: [], definition }],
});

describe('ProcessRepository', () => {
  it('lädt gültige Definition und cached sie', async () => {
    const src = fixtureSource();
    const spy = vi.spyOn(src, 'loadDefinition');
    const repo = new ProcessRepository(src);
    expect((await repo.listProcesses()).map((p) => p.processId)).toEqual(['fixture-branching']);
    const a = await repo.getProcess('fixture-branching');
    const b = await repo.getProcess('fixture-branching');
    expect(a).toBe(b);
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it('meldet unbekannte Prozess-ID', async () => {
    await expect(new ProcessRepository(fixtureSource()).getProcess('nope')).rejects.toThrow(ProcessDataError);
  });

  it('meldet ungültige Definition mit Issues (fehlerhafte Kante)', async () => {
    const bad = mutate((d: any) => (d.edges[0].to = 'ghost'));
    const repo = new ProcessRepository(new EmbeddedProcessSource({ 'catalog/catalog.json': catalog(), 'processes/fixture-branching.process.json': bad }));
    const err = await repo.getProcess('fixture-branching').catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ProcessDataError);
    expect((err as ProcessDataError).issues.map((i) => i.code)).toContain('dangling-edge');
  });

  it('erkennt Abweichung zwischen Katalog-ID und Definition-ID', async () => {
    const repo = new ProcessRepository(
      new EmbeddedProcessSource({ 'catalog/catalog.json': catalog('processes/x.json', 'other'), 'processes/x.json': fixtureProcessJson() }),
    );
    const err = (await repo.getProcess('other').catch((e: unknown) => e)) as ProcessDataError;
    expect(err.issues[0]?.code).toBe('catalog-id-mismatch');
  });

  it('lehnt ungültigen Katalog ab und cached den Fehler nicht dauerhaft', async () => {
    let good = false;
    const src = { loadCatalog: () => Promise.resolve(good ? catalog() : { schemaVersion: 9 }), loadDefinition: () => Promise.resolve(fixtureProcessJson()) };
    const repo = new ProcessRepository(src);
    await expect(repo.getCatalog()).rejects.toThrow(ProcessDataError);
    good = true;
    await expect(repo.getCatalog()).resolves.toBeTruthy();
  });

  it('validateAll sammelt Fehler statt abzubrechen', async () => {
    const repo = new ProcessRepository(
      new EmbeddedProcessSource({ 'catalog/catalog.json': catalog(), 'processes/fixture-branching.process.json': { nope: true } }),
    );
    const r = await repo.validateAll();
    expect(r.ok).toBe(false);
    expect(r.errors).toHaveLength(1);
    expect((await new ProcessRepository(fixtureSource()).validateAll()).ok).toBe(true);
  });
});

describe('ProcessSource', () => {
  it('FetchProcessSource nutzt relative Basis und meldet HTTP-Fehler', async () => {
    const calls: string[] = [];
    const fake = ((url: string) => {
      calls.push(url);
      return Promise.resolve(url.endsWith('missing.json') ? { ok: false, status: 404 } : { ok: true, json: () => Promise.resolve({ x: 1 }) });
    }) as unknown as typeof fetch;
    const s = new FetchProcessSource('http://h/sub/data', fake);
    await expect(s.loadCatalog()).resolves.toEqual({ x: 1 });
    await expect(s.loadDefinition('processes/missing.json')).rejects.toThrow(/404/);
    expect(calls).toEqual(['http://h/sub/data/catalog/catalog.json', 'http://h/sub/data/processes/missing.json']);
  });
  it('EmbeddedProcessSource liefert Kopien und meldet fehlende Dateien', async () => {
    const s = new EmbeddedProcessSource({ 'catalog/catalog.json': { a: 1 } });
    const a = (await s.loadCatalog()) as { a: number };
    a.a = 2;
    expect(await s.loadCatalog()).toEqual({ a: 1 });
    await expect(s.loadDefinition('processes/none.json')).rejects.toThrow(/fehlt/);
    await expect(s.loadDefinition('__proto__')).rejects.toThrow();
  });
});
