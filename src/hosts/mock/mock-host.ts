import type { AppApi } from '../../app/types.ts';
import type { AppEvent, HostAdapter, HostInitOptions, ThemeName } from '../types.ts';

/**
 * Mock-Host für Tests und Entwicklung: simuliert Host-Aufrufe (Initialisierung, Theme, Resize)
 * ohne echten Standalone-/BC-Kontext und zeichnet alle App-Ereignisse auf.
 */
export class MockHost implements HostAdapter {
  readonly kind = 'mock' as const;
  readonly events: AppEvent[] = [];
  #app: AppApi | null = null;
  readonly #autoInit: HostInitOptions | null;

  /** @param autoInit wenn gesetzt, initialisiert attach() die App sofort mit diesen Optionen. */
  constructor(autoInit: HostInitOptions | null = null) {
    this.#autoInit = autoInit;
  }

  attach(app: AppApi): () => void {
    this.#app = app;
    if (this.#autoInit) void app.initialize(this.#autoInit);
    return () => {
      this.#app = null;
    };
  }

  emit(event: AppEvent): void {
    this.events.push(event);
  }

  // --- Host-seitige Simulation -------------------------------------------------
  private get app(): AppApi {
    if (!this.#app) throw new Error('MockHost ist nicht an eine App gebunden.');
    return this.#app;
  }
  simulateInitialize(options: HostInitOptions = {}): Promise<void> {
    return this.app.initialize(options);
  }
  simulateTheme(theme: ThemeName): void {
    this.app.setTheme(theme);
  }
  simulateResize(width: number, height: number): void {
    this.app.resize(width, height);
  }
  simulateSelect(processId: string, scenarioId?: string): Promise<void> {
    return this.app.selectProcess(processId, scenarioId ?? null);
  }
  eventsOfType<T extends AppEvent['type']>(type: T): Extract<AppEvent, { type: T }>[] {
    return this.events.filter((e): e is Extract<AppEvent, { type: T }> => e.type === type);
  }
}
