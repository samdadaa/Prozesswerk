import type { AppApi } from '../../app/types.ts';
import type { AppEvent, HostAdapter, HostInitOptions, ThemeName } from '../types.ts';

/** Minimale Browser-Umgebung, injizierbar für Tests. Alle Pfade relativ; keine Domain-Wurzel-Annahmen. */
export interface StandaloneEnv {
  getHash(): string;
  setHash(hash: string): void;
  getSearch(): string;
  prefersDark(): boolean;
  prefersReducedMotion(): boolean;
  getSize(): { width: number; height: number };
  /** Optional: gespeicherte Themenwahl (z. B. gemeinsam mit einer Einbettungsseite derselben Domain). */
  readTheme?(): ThemeName | null;
  saveTheme?(theme: ThemeName): void;
  onHashChange(cb: () => void): () => void;
  onResize(cb: () => void): () => void;
}

/**
 * @param themeStorageKey Optional (Deployment-Konfiguration): localStorage-Schlüssel, unter dem die Themenwahl gelesen und
 * gespeichert wird. Ohne Schlüssel gilt nur die Systemeinstellung. Fehler/Sperre von localStorage werden ignoriert.
 */
export function browserEnv(themeStorageKey?: string): StandaloneEnv {
  const storage = (): Storage | null => {
    try {
      return themeStorageKey ? globalThis.localStorage : null;
    } catch {
      return null;
    }
  };
  return {
    readTheme: () => {
      try {
        const v = themeStorageKey ? storage()?.getItem(themeStorageKey) : null;
        return v === 'light' || v === 'dark' ? v : null;
      } catch {
        return null;
      }
    },
    saveTheme: (t) => {
      try {
        if (themeStorageKey) storage()?.setItem(themeStorageKey, t);
      } catch {
        /* Speicher gesperrt: Wahl gilt nur für diese Sitzung */
      }
    },
    getHash: () => location.hash,
    setHash: (h) => {
      if (location.hash !== h) location.hash = h;
    },
    getSearch: () => location.search,
    prefersDark: () => matchMedia('(prefers-color-scheme: dark)').matches,
    prefersReducedMotion: () => matchMedia('(prefers-reduced-motion: reduce)').matches,
    getSize: () => ({ width: window.innerWidth, height: window.innerHeight }),
    onHashChange(cb) {
      window.addEventListener('hashchange', cb);
      return () => window.removeEventListener('hashchange', cb);
    },
    onResize(cb) {
      window.addEventListener('resize', cb);
      return () => window.removeEventListener('resize', cb);
    },
  };
}

/** Hash-Routing: `#/process/<id>` oder `#/process/<id>/<scenarioId>`; `#/` = Übersicht. */
export function parseHashRoute(hash: string): { processId: string; scenarioId: string | null } | null {
  const m = /^#?\/process\/([^/?#]+)(?:\/([^/?#]+))?\/?$/.exec(hash);
  if (!m?.[1]) return null;
  try {
    return { processId: decodeURIComponent(m[1]), scenarioId: m[2] ? decodeURIComponent(m[2]) : null };
  } catch {
    return null;
  }
}

export function formatHashRoute(processId: string | null, scenarioId: string | null): string {
  if (!processId) return '#/';
  return `#/process/${encodeURIComponent(processId)}${scenarioId ? `/${encodeURIComponent(scenarioId)}` : ''}`;
}

/** Host für GitHub Pages und lokale Nutzung (Standalone im Browser). */
export class StandaloneHost implements HostAdapter {
  readonly kind = 'standalone' as const;
  readonly #env: StandaloneEnv;
  #app: AppApi | null = null;

  constructor(env: StandaloneEnv = browserEnv()) {
    this.#env = env;
  }

  attach(app: AppApi): () => void {
    this.#app = app;
    const query = new URLSearchParams(this.#env.getSearch());
    const theme = query.get('theme');
    const route = parseHashRoute(this.#env.getHash());
    const options: HostInitOptions = {
      theme: theme === 'light' || theme === 'dark' ? theme : (this.#env.readTheme?.() ?? (this.#env.prefersDark() ? 'dark' : 'light')),
      reducedMotion: this.#env.prefersReducedMotion(),
    };
    const pid = route?.processId ?? query.get('process');
    if (pid) options.processId = pid;
    const sid = route?.scenarioId ?? query.get('scenario');
    if (sid) options.scenarioId = sid;
    void app.initialize(options);
    const size = this.#env.getSize();
    app.resize(size.width, size.height);

    const offHash = this.#env.onHashChange(() => {
      const r = parseHashRoute(this.#env.getHash());
      const cur = app.getState();
      if (r) {
        // Eigene Hash-Änderung (aus emit) nicht erneut anwenden: würde den Workflow zurücksetzen.
        if (r.processId !== cur.processId || r.scenarioId !== cur.scenarioId) void app.selectProcess(r.processId, r.scenarioId);
      }
      else if (cur.processId) app.clearSelection();
    });
    // Themenwahl des Benutzers merken (nur wenn die Umgebung Speichern unterstützt).
    let lastTheme = app.getState().theme;
    const offTheme = app.subscribe((s) => {
      if (s.theme === lastTheme) return;
      lastTheme = s.theme;
      this.#env.saveTheme?.(s.theme);
    });
    const offResize = this.#env.onResize(() => {
      const s = this.#env.getSize();
      app.resize(s.width, s.height);
    });
    return () => {
      offHash();
      offTheme();
      offResize();
      this.#app = null;
    };
  }

  emit(event: AppEvent): void {
    if (event.type !== 'process-changed' || !this.#app) return;
    const { scenarioId } = this.#app.getState();
    this.#env.setHash(formatHashRoute(event.processId, event.processId ? scenarioId : null));
  }
}

export type { ThemeName };
