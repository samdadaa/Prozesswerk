import type { AppApi } from '../app/types.ts';

export type HostKind = 'standalone' | 'business-central' | 'mock';
export type ThemeName = 'light' | 'dark';

/** Startparameter, die ein Host der App mitgibt (alle optional). */
export interface HostInitOptions {
  processId?: string;
  scenarioId?: string;
  theme?: ThemeName;
  reducedMotion?: boolean;
  locale?: string;
}

/** Ereignisse von der App an den Host (z. B. BC-AL-Events). */
export type AppEvent =
  | { type: 'ready' }
  | { type: 'process-changed'; processId: string | null }
  | { type: 'step-changed'; processId: string; nodeId: string; stepIndex: number; status: string }
  | { type: 'error'; code: string; message: string };

/**
 * Host-Adapter: die einzige Stelle mit hostspezifischem Wissen.
 * Der Host ruft die App ausschließlich über `AppApi`; die App meldet über `emit`.
 */
export interface HostAdapter {
  readonly kind: HostKind;
  /** Bindet den Host an die App. Ruft ggf. `app.initialize(...)`; gibt Cleanup zurück. */
  attach(app: AppApi): Promise<() => void> | (() => void);
  /** App -> Host. Darf nie werfen (Host-Fehler dürfen die App nicht beschädigen). */
  emit(event: AppEvent): void;
}
