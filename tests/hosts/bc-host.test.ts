import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app/index.ts';
import { BC_EVENTS, BC_PROCEDURES, BusinessCentralHost, parseBcOptions, type BcBridge } from '../../src/hosts/index.ts';
import { ROOT, fixtureSource } from '../helpers.ts';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

function fakeBridge() {
  const calls: Array<[string, unknown[]]> = [];
  const procs: Record<string, (...a: string[]) => void> = {};
  const resizeCbs = new Set<() => void>();
  let size = { width: 800, height: 600 };
  const bridge: BcBridge = {
    invoke: (n, a) => void calls.push([n, a]),
    expose: (n, fn) => void (procs[n] = fn),
    getSize: () => size,
    onResize: (cb) => (resizeCbs.add(cb), () => resizeCbs.delete(cb)),
  };
  return { bridge, calls, procs, resize(w: number, h: number) { size = { width: w, height: h }; resizeCbs.forEach((c) => c()); } };
}
const settle = () => new Promise((r) => setTimeout(r, 5));

describe('BusinessCentralHost mit simulierter BC-Brücke (kein echtes BC)', () => {
  it('exponiert alle AL-Prozeduren und meldet ControlReady erst nach geladenem Katalog', async () => {
    const f = fakeBridge();
    createApp({ source: fixtureSource(), host: new BusinessCentralHost(f.bridge) });
    expect(Object.keys(f.procs).sort()).toEqual([...BC_PROCEDURES].sort());
    await settle();
    expect(f.calls[0]).toEqual(['ControlReady', []]);
  });

  it('Initialize(JSON) aus AL: Theme + Vorauswahl; Rückmeldungen als AL-Events', async () => {
    const f = fakeBridge();
    const app = createApp({ source: fixtureSource(), host: new BusinessCentralHost(f.bridge) });
    await settle();
    f.procs.Initialize!('{"theme":"dark","processId":"fixture-branching","scenarioId":"via-y"}');
    await settle();
    expect(app.getState()).toMatchObject({ theme: 'dark', processId: 'fixture-branching', scenarioId: 'via-y' });
    expect(f.calls).toContainEqual(['ProcessChanged', ['fixture-branching', '']]);
    app.getWorkflow()!.next();
    expect(f.calls.at(-1)).toEqual(['ProcessChanged', ['fixture-branching', 'a']]);
  });

  it('SelectProcess / SetTheme / Resize; leere ProcessId = Übersicht; ungültiges Theme ignoriert', async () => {
    const f = fakeBridge();
    const app = createApp({ source: fixtureSource(), host: new BusinessCentralHost(f.bridge) });
    await settle();
    f.procs.SelectProcess!('fixture-branching', '');
    await settle();
    expect(app.getState().processId).toBe('fixture-branching');
    f.procs.SelectProcess!('', '');
    expect(app.getState().processId).toBeNull();
    f.procs.SetTheme!('dark');
    f.procs.SetTheme!('neon');
    expect(app.getState().theme).toBe('dark');
    f.resize(300, 200);
    expect(app.getState().viewport).toEqual({ width: 300, height: 200 });
  });

  it('Fehler werden als ErrorOccurred gemeldet', async () => {
    const f = fakeBridge();
    createApp({ source: fixtureSource(), host: new BusinessCentralHost(f.bridge) });
    await settle();
    f.procs.SelectProcess!('gibt-es-nicht', '');
    await settle();
    expect(f.calls.at(-1)?.[0]).toBe('ErrorOccurred');
  });

  it('Werfende Brücke legt die App nicht lahm', async () => {
    const f = fakeBridge();
    f.bridge.invoke = () => { throw new Error('kein BC'); };
    const app = createApp({ source: fixtureSource(), host: new BusinessCentralHost(f.bridge) });
    await settle();
    expect(app.getState().status).toBe('ready');
  });

  it('parseBcOptions ist defensiv', () => {
    expect(parseBcOptions('')).toEqual({});
    expect(parseBcOptions('kein json')).toEqual({});
    expect(parseBcOptions('[1]')).toEqual({});
    expect(parseBcOptions('{"theme":"x","processId":5,"extra":1}')).toEqual({});
    expect(parseBcOptions('{"theme":"light","reducedMotion":true,"locale":"de"}')).toEqual({ theme: 'light', reducedMotion: true, locale: 'de' });
  });
});

describe('AL-Vertrag stimmt mit dem Host-Adapter überein', () => {
  const al = readFileSync(join(ROOT, 'platform/business-central/src/ControlAddIns/ProzesswerkControlAddIn.al'), 'utf8');
  const page = readFileSync(join(ROOT, 'platform/business-central/src/Pages/ProzesswerkPage.Page.al'), 'utf8');
  it('controladdin deklariert exakt die Events und Prozeduren des Adapters', () => {
    const events = [...al.matchAll(/^\s*event (\w+)\(/gm)].map((m) => m[1]);
    const procs = [...al.matchAll(/^\s*procedure (\w+)\(/gm)].map((m) => m[1]);
    expect(events.sort()).toEqual([...BC_EVENTS].sort());
    expect(procs.sort()).toEqual([...BC_PROCEDURES].sort());
  });
  it('Page bindet nur Add-in-Events des Vertrags und ruft nur vertragliche Prozeduren', () => {
    for (const m of page.matchAll(/trigger (\w+)\(/g)) expect(BC_EVENTS as readonly string[]).toContain(m[1]);
    for (const m of page.matchAll(/(?:Prozesswerk|CurrPage\.Prozesswerk)\.(\w+)\(/g)) expect(BC_PROCEDURES as readonly string[]).toContain(m[1]);
  });
  it('Add-in referenziert die gebauten Ressourcen', () => {
    for (const f of ['prozesswerk.js', 'prozesswerk.css', 'startup.js']) expect(al).toContain(`resources/${f}`);
  });
});
