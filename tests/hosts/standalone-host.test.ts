import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app/index.ts';
import { StandaloneHost, formatHashRoute, parseHashRoute, type StandaloneEnv } from '../../src/hosts/index.ts';
import { fixtureSource } from '../helpers.ts';

function fakeEnv(init: { hash?: string; search?: string; dark?: boolean; reduced?: boolean } = {}) {
  let hash = init.hash ?? '';
  const hashCbs = new Set<() => void>();
  const resizeCbs = new Set<() => void>();
  let size = { width: 1024, height: 768 };
  const env: StandaloneEnv = {
    getHash: () => hash,
    setHash: (h) => { if (h !== hash) { hash = h; hashCbs.forEach((c) => c()); } },
    getSearch: () => init.search ?? '',
    prefersDark: () => init.dark ?? false,
    prefersReducedMotion: () => init.reduced ?? false,
    getSize: () => size,
    onHashChange: (cb) => (hashCbs.add(cb), () => hashCbs.delete(cb)),
    onResize: (cb) => (resizeCbs.add(cb), () => resizeCbs.delete(cb)),
  };
  return { env, getHash: () => hash, setHash: env.setHash, resize(w: number, h: number) { size = { width: w, height: h }; resizeCbs.forEach((c) => c()); } };
}
const settle = () => new Promise((r) => setTimeout(r, 5));

describe('Hash-Routing', () => {
  it('parst und formatiert Routen roundtrip', () => {
    expect(parseHashRoute('#/process/a')).toEqual({ processId: 'a', scenarioId: null });
    expect(parseHashRoute('#/process/a/s1')).toEqual({ processId: 'a', scenarioId: 's1' });
    expect(parseHashRoute('#/')).toBeNull();
    expect(parseHashRoute('#/process/%E0%A4%A')).toBeNull();
    expect(parseHashRoute('#/process/a/b/c')).toBeNull();
    expect(formatHashRoute('a b', 's')).toBe('#/process/a%20b/s');
    expect(parseHashRoute(formatHashRoute('a b', 's'))).toEqual({ processId: 'a b', scenarioId: 's' });
    expect(formatHashRoute(null, 's')).toBe('#/');
  });
});

describe('StandaloneHost', () => {
  it('übernimmt System-Theme/Reduced-Motion und Größe', async () => {
    const f = fakeEnv({ dark: true, reduced: true });
    const app = createApp({ source: fixtureSource(), host: new StandaloneHost(f.env) });
    await settle();
    expect(app.getState()).toMatchObject({ theme: 'dark', reducedMotion: true, viewport: { width: 1024, height: 768 } });
    f.resize(500, 300);
    expect(app.getState().viewport).toEqual({ width: 500, height: 300 });
  });

  it('?theme überschreibt Systemvorgabe; ungültige Werte werden ignoriert', async () => {
    const f = fakeEnv({ search: '?theme=light', dark: true });
    const app = createApp({ source: fixtureSource(), host: new StandaloneHost(f.env) });
    await settle();
    expect(app.getState().theme).toBe('light');
    const g = fakeEnv({ search: '?theme=<script>', dark: false });
    const app2 = createApp({ source: fixtureSource(), host: new StandaloneHost(g.env) });
    await settle();
    expect(app2.getState().theme).toBe('light');
  });

  it('gespeicherte Themenwahl hat Vorrang vor dem System und wird bei Änderung gespeichert', async () => {
    const f = fakeEnv({ dark: true });
    let stored: 'light' | 'dark' | null = 'light';
    f.env.readTheme = () => stored;
    f.env.saveTheme = (t) => { stored = t; };
    const app = createApp({ source: fixtureSource(), host: new StandaloneHost(f.env) });
    await settle();
    expect(app.getState().theme).toBe('light');
    app.setTheme('dark');
    expect(stored).toBe('dark');
  });

  it('Deep-Link im Hash wählt Prozess vor; Auswahl schreibt Hash zurück', async () => {
    const f = fakeEnv({ hash: '#/process/fixture-branching/via-y' });
    const app = createApp({ source: fixtureSource(), host: new StandaloneHost(f.env) });
    await settle();
    expect(app.getState()).toMatchObject({ processId: 'fixture-branching', scenarioId: 'via-y' });
    app.clearSelection();
    expect(f.getHash()).toBe('#/');
    await app.selectProcess('fixture-branching');
    expect(f.getHash()).toBe('#/process/fixture-branching');
  });

  it('Hash-Änderung (Browser zurück) navigiert, ohne laufenden Workflow zurückzusetzen', async () => {
    const f = fakeEnv();
    const app = createApp({ source: fixtureSource(), host: new StandaloneHost(f.env) });
    await settle();
    await app.selectProcess('fixture-branching');
    app.getWorkflow()!.next();
    const wf = app.getWorkflow();
    f.setHash('#/process/fixture-branching'); // gleicher Hash -> nichts
    expect(app.getWorkflow()).toBe(wf);
    expect(app.getWorkflow()!.view.stepIndex).toBe(1);
    f.setHash('#/');
    expect(app.getState().processId).toBeNull();
  });

  it('Unbekannter Prozess im Deep-Link: Fehlermeldung, Übersicht bleibt', async () => {
    const f = fakeEnv({ hash: '#/process/unbekannt' });
    const app = createApp({ source: fixtureSource(), host: new StandaloneHost(f.env) });
    await settle();
    expect(app.getState().processId).toBeNull();
    expect(app.getState().error?.code).toBe('process-data-invalid');
    expect(app.getState().catalog).toHaveLength(1);
  });
});
