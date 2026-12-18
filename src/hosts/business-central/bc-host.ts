import type { AppApi } from '../../app/types.ts';
import type { AppEvent, HostAdapter, HostInitOptions } from '../types.ts';

/**
 * Brücke zum BC-Client. In BC existiert global `Microsoft.Dynamics.NAV.InvokeExtensibilityMethod`.
 * Injizierbar, damit der Adapter ohne echtes BC testbar ist.
 */
export interface BcBridge {
  /** Ruft ein im AL-Control-Add-in deklariertes Event auf. */
  invoke(eventName: BcEventName, args: unknown[]): void;
  /** Registriert eine von AL aufrufbare Prozedur (BC ruft globale Funktionen im Add-in-Frame). */
  expose(procedureName: BcProcedureName, fn: (...args: string[]) => void): void;
  getSize(): { width: number; height: number };
  onResize(cb: () => void): () => void;
}

/** Events Add-in -> AL (müssen exakt dem AL-controladdin entsprechen). */
export type BcEventName = 'ControlReady' | 'ProcessChanged' | 'ErrorOccurred';
/** Prozeduren AL -> Add-in. */
export type BcProcedureName = 'Initialize' | 'SelectProcess' | 'SetTheme';

export const BC_EVENTS: readonly BcEventName[] = ['ControlReady', 'ProcessChanged', 'ErrorOccurred'];
export const BC_PROCEDURES: readonly BcProcedureName[] = ['Initialize', 'SelectProcess', 'SetTheme'];

/** Bridge für die echte BC-Laufzeit. Nur in einem BC-Control-Add-in-Frame aufrufen. */
export function realBcBridge(win: Window = window): BcBridge {
  type Nav = { Microsoft?: { Dynamics?: { NAV?: { InvokeExtensibilityMethod?: (n: string, a: unknown[]) => void } } } };
  return {
    invoke(name, args) {
      const fn = (win as unknown as Nav).Microsoft?.Dynamics?.NAV?.InvokeExtensibilityMethod;
      if (!fn) throw new Error('Microsoft.Dynamics.NAV.InvokeExtensibilityMethod nicht verfügbar (kein BC-Kontext).');
      fn(name, args);
    },
    expose(name, fn) {
      (win as unknown as Record<string, unknown>)[name] = fn;
    },
    getSize: () => ({ width: win.innerWidth, height: win.innerHeight }),
    onResize(cb) {
      win.addEventListener('resize', cb);
      return () => win.removeEventListener('resize', cb);
    },
  };
}

/** Sicheres Parsen der von AL gelieferten Optionen (JSON-Text, unbekannte Felder werden ignoriert). */
export function parseBcOptions(json: string): HostInitOptions {
  let raw: unknown;
  try {
    raw = JSON.parse(json || '{}');
  } catch {
    return {};
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return {};
  const r = raw as Record<string, unknown>;
  const out: HostInitOptions = {};
  if (r.theme === 'light' || r.theme === 'dark') out.theme = r.theme;
  if (typeof r.processId === 'string' && r.processId) out.processId = r.processId;
  if (typeof r.scenarioId === 'string' && r.scenarioId) out.scenarioId = r.scenarioId;
  if (typeof r.reducedMotion === 'boolean') out.reducedMotion = r.reducedMotion;
  if (typeof r.locale === 'string' && r.locale) out.locale = r.locale;
  return out;
}

/** Adapter für das BC-JavaScript-Control-Add-in. Read-only: nur Anzeige-Steuerung, keine BC-Daten. */
export class BusinessCentralHost implements HostAdapter {
  readonly kind = 'business-central' as const;
  readonly #bridge: BcBridge;

  constructor(bridge: BcBridge) {
    this.#bridge = bridge;
  }

  attach(app: AppApi): () => void {
    const b = this.#bridge;
    // Katalog sofort laden; Host-Optionen kommen später per Initialize() aus AL (Mehrfachaufruf erlaubt).
    b.expose('Initialize', (json = '') => void app.initialize(parseBcOptions(json)));
    b.expose('SelectProcess', (processId = '', scenarioId = '') => {
      if (processId) void app.selectProcess(processId, scenarioId || null);
      else app.clearSelection();
    });
    b.expose('SetTheme', (theme = '') => {
      if (theme === 'light' || theme === 'dark') app.setTheme(theme);
    });
    const size = b.getSize();
    app.resize(size.width, size.height);
    const off = b.onResize(() => {
      const s = b.getSize();
      app.resize(s.width, s.height);
    });
    void app.initialize({});
    return off;
  }

  emit(event: AppEvent): void {
    try {
      switch (event.type) {
        case 'ready':
          this.#bridge.invoke('ControlReady', []);
          break;
        case 'process-changed':
          this.#bridge.invoke('ProcessChanged', [event.processId ?? '', '']);
          break;
        case 'step-changed':
          this.#bridge.invoke('ProcessChanged', [event.processId, event.nodeId]);
          break;
        case 'error':
          this.#bridge.invoke('ErrorOccurred', [event.code, event.message]);
          break;
      }
    } catch {
      /* Fehlende/fehlerhafte BC-Brücke darf die App nicht stoppen. */
    }
  }
}
