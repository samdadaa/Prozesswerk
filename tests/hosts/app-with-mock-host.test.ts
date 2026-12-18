import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app/index.ts';
import { MockHost } from '../../src/hosts/index.ts';
import { EmbeddedProcessSource } from '../../src/core/repository/index.ts';
import { fixtureSource, mutate } from '../helpers.ts';

const tick = () => new Promise((r) => setTimeout(r, 0));

describe('App-Bootstrap über Mock-Host (ohne BC, ohne DOM)', () => {
  it('initialisiert, lädt Katalog und meldet ready', async () => {
    const host = new MockHost();
    const app = createApp({ source: fixtureSource(), host });
    await tick();
    expect(app.getState().status).toBe('booting');
    await host.simulateInitialize({ theme: 'dark', locale: 'de' });
    const s = app.getState();
    expect(s.status).toBe('ready');
    expect(s.theme).toBe('dark');
    expect(s.catalog.map((c) => c.processId)).toEqual(['fixture-branching']);
    expect(host.eventsOfType('ready')).toHaveLength(1);
  });

  it('Mehrfaches initialize lädt den Katalog nur einmal, wendet aber Optionen an', async () => {
    const host = new MockHost();
    let loads = 0;
    const base = fixtureSource();
    const app = createApp({ source: { loadCatalog: () => (loads++, base.loadCatalog()), loadDefinition: (p) => base.loadDefinition(p) }, host });
    await host.simulateInitialize({});
    await host.simulateInitialize({ theme: 'dark', processId: 'fixture-branching' });
    expect(loads).toBe(1);
    expect(host.eventsOfType('ready')).toHaveLength(1);
    expect(app.getState().theme).toBe('dark');
    expect(app.getState().processId).toBe('fixture-branching');
  });

  it('Vorauswahl über Host-Optionen startet Workflow (inkl. Szenario)', async () => {
    const host = new MockHost({ processId: 'fixture-branching', scenarioId: 'via-y' });
    const app = createApp({ source: fixtureSource(), host });
    await tick(); await tick(); await tick();
    expect(app.getState().processId).toBe('fixture-branching');
    expect(app.getWorkflow()?.view.scenarioId).toBe('via-y');
  });

  it('meldet Schrittwechsel und Prozesswechsel an den Host', async () => {
    const host = new MockHost();
    const app = createApp({ source: fixtureSource(), host });
    await host.simulateInitialize();
    await host.simulateSelect('fixture-branching');
    app.getWorkflow()!.next();
    expect(host.eventsOfType('process-changed').at(-1)?.processId).toBe('fixture-branching');
    expect(host.eventsOfType('step-changed').at(-1)).toMatchObject({ nodeId: 'a', stepIndex: 1 });
    app.clearSelection();
    expect(host.eventsOfType('process-changed').at(-1)?.processId).toBeNull();
    expect(app.getWorkflow()).toBeNull();
  });

  it('Theme und Resize vom Host; ungültige Größen werden ignoriert', async () => {
    const host = new MockHost();
    const app = createApp({ source: fixtureSource(), host });
    await host.simulateInitialize();
    host.simulateTheme('dark');
    host.simulateResize(640, 400);
    host.simulateResize(-1, Number.NaN);
    expect(app.getState().theme).toBe('dark');
    expect(app.getState().viewport).toEqual({ width: 640, height: 400 });
  });

  it('Unbekannter Prozess: Fehler gemeldet, App bleibt bedienbar', async () => {
    const host = new MockHost();
    const app = createApp({ source: fixtureSource(), host });
    await host.simulateInitialize();
    await host.simulateSelect('gibt-es-nicht');
    expect(app.getState().status).toBe('ready');
    expect(app.getState().error?.code).toBe('process-data-invalid');
    expect(host.eventsOfType('error')).toHaveLength(1);
    await host.simulateSelect('fixture-branching');
    expect(app.getState().error).toBeNull();
  });

  it('Defekter Prozess wird als Fehler gemeldet statt zu crashen', async () => {
    const host = new MockHost();
    const bad = mutate((d: any) => (d.edges[0].to = 'ghost'));
    const cat = { schemaVersion: 1, language: 'de', processes: [{ processId: 'fixture-branching', name: 'n', category: 'c', summary: 's', tags: [], definition: 'processes/f.json' }] };
    const app = createApp({ source: new EmbeddedProcessSource({ 'catalog/catalog.json': cat, 'processes/f.json': bad }), host });
    await host.simulateInitialize();
    await host.simulateSelect('fixture-branching');
    expect(app.getState().error?.message).toMatch(/dangling-edge/);
    expect(app.getWorkflow()).toBeNull();
  });

  it('Defekter Katalog -> Status error', async () => {
    const host = new MockHost();
    const app = createApp({ source: new EmbeddedProcessSource({ 'catalog/catalog.json': { schemaVersion: 7 } }), host });
    await host.simulateInitialize();
    expect(app.getState().status).toBe('error');
    expect(app.getState().error?.code).toBe('catalog-invalid');
  });

  it('Schnelle Folgeauswahl: letzte Auswahl gewinnt', async () => {
    const host = new MockHost();
    const app = createApp({ source: fixtureSource(), host });
    await host.simulateInitialize();
    const p1 = host.simulateSelect('fixture-branching', 'via-y');
    app.clearSelection();
    const p2 = host.simulateSelect('fixture-branching');
    await Promise.all([p1, p2]);
    expect(app.getWorkflow()?.view.scenarioId).toBeNull();
  });

  it('Fehler in Host.emit beschädigen die App nicht', async () => {
    const host = new MockHost();
    host.emit = () => { throw new Error('host kaputt'); };
    const app = createApp({ source: fixtureSource(), host });
    await host.simulateInitialize();
    await host.simulateSelect('fixture-branching');
    expect(app.getWorkflow()).not.toBeNull();
  });

  it('dispose stoppt Benachrichtigungen', async () => {
    const host = new MockHost();
    const app = createApp({ source: fixtureSource(), host });
    await host.simulateInitialize();
    let n = 0;
    app.subscribe(() => n++);
    app.dispose();
    app.setTheme('dark');
    expect(n).toBe(0);
  });
});
