import type { CatalogEntry, ProcessCatalog, ProcessDefinition } from '../types/index.ts';
import { checkCrossLinks, formatIssues, hasErrors, validateCatalog, validateProcess, type ValidationIssue } from '../validation/index.ts';
import type { ProcessSource } from './source.ts';

export class ProcessDataError extends Error {
  readonly issues: readonly ValidationIssue[];
  readonly subject: string;
  constructor(subject: string, issues: readonly ValidationIssue[], message?: string) {
    super(`${subject}: ${message ?? formatIssues(issues)}`);
    this.name = 'ProcessDataError';
    this.subject = subject;
    this.issues = issues;
  }
}

/** Lädt, validiert und cached Katalog und Prozessdefinitionen. Wirft ProcessDataError bei ungültigen Daten. */
export class ProcessRepository {
  readonly #source: ProcessSource;
  #catalog: Promise<ProcessCatalog> | undefined;
  readonly #defs = new Map<string, Promise<ProcessDefinition>>();

  constructor(source: ProcessSource) {
    this.#source = source;
  }

  getCatalog(): Promise<ProcessCatalog> {
    this.#catalog ??= this.#loadCatalog().catch((e: unknown) => {
      this.#catalog = undefined; // Fehler nicht dauerhaft cachen
      throw e;
    });
    return this.#catalog;
  }

  async listProcesses(): Promise<readonly CatalogEntry[]> {
    return (await this.getCatalog()).processes;
  }

  getProcess(processId: string): Promise<ProcessDefinition> {
    let p = this.#defs.get(processId);
    if (!p) {
      p = this.#loadProcess(processId).catch((e: unknown) => {
        this.#defs.delete(processId);
        throw e;
      });
      this.#defs.set(processId, p);
    }
    return p;
  }

  async #loadCatalog(): Promise<ProcessCatalog> {
    const res = validateCatalog(await this.#source.loadCatalog());
    if (!res.ok || !res.value) throw new ProcessDataError('Katalog ungültig', res.issues);
    return res.value;
  }

  async #loadProcess(processId: string): Promise<ProcessDefinition> {
    const entry = (await this.getCatalog()).processes.find((p) => p.processId === processId);
    if (!entry) throw new ProcessDataError(`Prozess "${processId}"`, [], 'nicht im Katalog enthalten');
    const res = validateProcess(await this.#source.loadDefinition(entry.definition));
    if (!res.ok || !res.value) throw new ProcessDataError(`Prozessdefinition "${processId}" ungültig`, res.issues);
    if (res.value.id !== entry.processId) {
      throw new ProcessDataError(`Prozessdefinition "${processId}" ungültig`, [
        { severity: 'error', code: 'catalog-id-mismatch', path: 'id', message: `Definition-ID "${res.value.id}" passt nicht zu Katalog-processId "${entry.processId}".` },
      ]);
    }
    return res.value;
  }

  /** Lädt und validiert alle Prozesse (für Tooling/CI). Sammelt Fehler statt beim ersten abzubrechen. */
  async validateAll(): Promise<{ ok: boolean; errors: ProcessDataError[] }> {
    const errors: ProcessDataError[] = [];
    let catalog: ProcessCatalog;
    try {
      catalog = await this.getCatalog();
    } catch (e) {
      return { ok: false, errors: [e as ProcessDataError] };
    }
    const loaded: ProcessDefinition[] = [];
    for (const entry of catalog.processes) {
      try {
        loaded.push(await this.getProcess(entry.processId));
      } catch (e) {
        errors.push(e as ProcessDataError);
      }
    }
    // Prozessübergreifende Verweise der Wissensartikel
    const byProcess = new Map<string, ValidationIssue[]>();
    for (const { processId, issue } of checkCrossLinks(loaded)) byProcess.set(processId, [...(byProcess.get(processId) ?? []), issue]);
    for (const [processId, issues] of byProcess) errors.push(new ProcessDataError(`Wissensverweise in "${processId}" ungültig`, issues));
    return { ok: errors.length === 0, errors };
  }
}

export { hasErrors };
