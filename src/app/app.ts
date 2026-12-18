import { ProcessDataError, ProcessRepository, type ProcessSource } from '../core/repository/index.ts';
import type { AppEvent, HostAdapter, HostInitOptions } from '../hosts/types.ts';
import { WorkflowController } from '../workflows/controller.ts';
import type { AppApi, AppState } from './types.ts';

export interface CreateAppOptions {
  source: ProcessSource;
  host: HostAdapter;
  /** Systemvorgaben (z. B. aus matchMedia), werden von Host-Optionen überschrieben. */
  defaults?: Partial<Pick<AppState, 'theme' | 'reducedMotion' | 'locale'>>;
}

/**
 * Gemeinsamer App-Bootstrap: DOM-frei und host-unabhängig.
 * UI-Schichten abonnieren Zustand/Workflow; Hosts steuern über AppApi.
 */
export function createApp(options: CreateAppOptions): AppApi {
  const repo = new ProcessRepository(options.source);
  const host = options.host;
  let state: AppState = {
    status: 'booting',
    error: null,
    catalog: [],
    processId: null,
    scenarioId: null,
    theme: options.defaults?.theme ?? 'light',
    reducedMotion: options.defaults?.reducedMotion ?? false,
    viewport: null,
    locale: options.defaults?.locale ?? 'de',
  };
  const stateListeners = new Set<(s: Readonly<AppState>) => void>();
  const eventListeners = new Set<(e: AppEvent) => void>();
  let workflow: WorkflowController | null = null;
  let workflowUnsub: (() => void) | null = null;
  let catalogPromise: Promise<boolean> | null = null;
  let disposeHost: (() => void) | null = null;
  let disposed = false;
  let selectToken = 0;

  const set = (patch: Partial<AppState>): void => {
    state = { ...state, ...patch };
    for (const l of [...stateListeners]) l(state);
  };
  const emit = (event: AppEvent): void => {
    for (const l of [...eventListeners]) {
      try {
        l(event);
      } catch {
        /* Beobachter dürfen die App nicht beschädigen */
      }
    }
    try {
      host.emit(event);
    } catch {
      /* Host-Fehler isolieren */
    }
  };
  const fail = (code: string, e: unknown): void => {
    const message = e instanceof Error ? e.message : String(e);
    set({ status: 'error', error: { code, message } });
    emit({ type: 'error', code, message });
  };

  async function selectProcess(processId: string, scenarioId: string | null = null): Promise<void> {
    const token = ++selectToken;
    try {
      const def = await repo.getProcess(processId);
      if (token !== selectToken || disposed) return; // neuere Auswahl hat Vorrang
      const wf = new WorkflowController(def, { scenarioId });
      workflowUnsub?.();
      workflow = wf;
      workflowUnsub = wf.subscribe(({ view }) =>
        emit({ type: 'step-changed', processId, nodeId: view.currentNode.id, stepIndex: view.stepIndex, status: view.status }),
      );
      set({ processId, scenarioId, error: null, status: 'ready' });
      emit({ type: 'process-changed', processId });
    } catch (e) {
      if (token !== selectToken) return;
      // Ungültige Auswahl/Daten: Fehler melden, App bleibt bedienbar (Übersicht).
      const code = e instanceof ProcessDataError ? 'process-data-invalid' : 'process-load-failed';
      const message = e instanceof Error ? e.message : String(e);
      set({ error: { code, message } });
      emit({ type: 'error', code, message });
    }
  }

  const api: AppApi = {
    getState: () => state,
    getWorkflow: () => workflow,
    async initialize(initOptions: HostInitOptions = {}) {
      // Mehrfachaufrufe erlaubt: Katalog wird nur einmal geladen, Optionen werden je Aufruf angewendet.
      const patch: Partial<AppState> = {};
      if (initOptions.theme) patch.theme = initOptions.theme;
      if (initOptions.reducedMotion !== undefined) patch.reducedMotion = initOptions.reducedMotion;
      if (initOptions.locale) patch.locale = initOptions.locale;
      if (Object.keys(patch).length) set(patch);
      catalogPromise ??= (async () => {
        try {
          set({ catalog: await repo.listProcesses(), status: 'ready', error: null });
        } catch (e) {
          fail(e instanceof ProcessDataError ? 'catalog-invalid' : 'catalog-load-failed', e);
          return false;
        }
        emit({ type: 'ready' });
        return true;
      })();
      if (!(await catalogPromise) || disposed) return;
      if (initOptions.processId) await selectProcess(initOptions.processId, initOptions.scenarioId ?? null);
    },
    selectProcess: (id, scenarioId = null) => selectProcess(id, scenarioId),
    clearSelection() {
      selectToken++;
      workflowUnsub?.();
      workflowUnsub = null;
      workflow = null;
      set({ processId: null, scenarioId: null });
      emit({ type: 'process-changed', processId: null });
    },
    setTheme: (theme) => set({ theme }),
    setReducedMotion: (reducedMotion) => set({ reducedMotion }),
    resize(width, height) {
      if (!Number.isFinite(width) || !Number.isFinite(height) || width < 0 || height < 0) return;
      set({ viewport: { width, height } });
    },
    subscribe(listener) {
      stateListeners.add(listener);
      return () => stateListeners.delete(listener);
    },
    onEvent(listener) {
      eventListeners.add(listener);
      return () => eventListeners.delete(listener);
    },
    dispose() {
      disposed = true;
      selectToken++;
      workflowUnsub?.();
      disposeHost?.();
      stateListeners.clear();
      eventListeners.clear();
    },
  };

  // Host binden; er ruft i. d. R. api.initialize(...)
  void Promise.resolve(host.attach(api)).then(
    (cleanup) => {
      if (disposed) cleanup();
      else disposeHost = cleanup;
    },
    (e: unknown) => fail('host-attach-failed', e),
  );
  return api;
}
