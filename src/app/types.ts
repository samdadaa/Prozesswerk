import type { CatalogEntry } from '../core/types/index.ts';
import type { AppEvent, HostInitOptions, ThemeName } from '../hosts/types.ts';
import type { WorkflowController } from '../workflows/controller.ts';

export type AppStatus = 'booting' | 'ready' | 'error';

export interface AppState {
  status: AppStatus;
  error: { code: string; message: string } | null;
  catalog: readonly CatalogEntry[];
  /** Aktuell gewählter Prozess oder null (Übersicht). */
  processId: string | null;
  scenarioId: string | null;
  theme: ThemeName;
  reducedMotion: boolean;
  /** Letzte bekannte Größe des Einbettungsbereichs (vom Host gemeldet). */
  viewport: { width: number; height: number } | null;
  locale: string;
}

/**
 * Öffentliche App-Schnittstelle: Einziger Weg für Hosts, Shell und Tests.
 * Gleiche API für Standalone, BC und Mock.
 */
export interface AppApi {
  getState(): Readonly<AppState>;
  /** Aktueller Workflow, falls ein Prozess gewählt ist. */
  getWorkflow(): WorkflowController | null;
  /** Initialisierung durch den Host (Theme, Vorauswahl, ...). Idempotent. */
  initialize(options?: HostInitOptions): Promise<void>;
  selectProcess(processId: string, scenarioId?: string | null): Promise<void>;
  /** Zurück zur Prozessübersicht. */
  clearSelection(): void;
  setTheme(theme: ThemeName): void;
  setReducedMotion(reduced: boolean): void;
  resize(width: number, height: number): void;
  subscribe(listener: (state: Readonly<AppState>) => void): () => void;
  /** Ereignisse App -> Host (unabhängig vom Host-Typ beobachtbar, z. B. für UI-Shell/Tests). */
  onEvent(listener: (event: AppEvent) => void): () => void;
  dispose(): void;
}
