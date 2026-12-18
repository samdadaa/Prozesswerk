/**
 * ProcessSource liefert rohe (unvalidierte) JSON-Daten. Wie sie beschafft werden
 * (fetch, eingebettet, Mock) ist Sache des Builds bzw. Hosts – nicht der Logik.
 */
/** Pfad des Katalogs ab Datenwurzel; Definitionspfade im Katalog gelten ebenfalls ab Datenwurzel. */
export const CATALOG_PATH = 'catalog/catalog.json';

export interface ProcessSource {
  loadCatalog(): Promise<unknown>;
  /** definitionPath: relativer Pfad aus dem Katalogeintrag. */
  loadDefinition(definitionPath: string): Promise<unknown>;
}

/** Lädt per fetch relativ zu `baseUrl` (Datenwurzel, enthält catalog/catalog.json und processes/...). */
export class FetchProcessSource implements ProcessSource {
  readonly #base: string;
  readonly #fetch: typeof fetch;
  constructor(baseUrl: string, fetchImpl: typeof fetch = (...a) => fetch(...a)) {
    this.#base = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
    this.#fetch = fetchImpl;
  }
  loadCatalog(): Promise<unknown> {
    return this.#get(CATALOG_PATH);
  }
  loadDefinition(definitionPath: string): Promise<unknown> {
    return this.#get(definitionPath);
  }
  async #get(rel: string): Promise<unknown> {
    const url = this.#base + rel;
    const res = await this.#fetch(url, { headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`HTTP ${res.status} beim Laden von ${url}`);
    return res.json();
  }
}

/** Eingebettete Daten: Schlüssel = Pfad ab Datenwurzel ("catalog/catalog.json", "processes/x.json"). */
export class EmbeddedProcessSource implements ProcessSource {
  readonly #files: Readonly<Record<string, unknown>>;
  constructor(files: Readonly<Record<string, unknown>>) {
    this.#files = files;
  }
  loadCatalog(): Promise<unknown> {
    return this.#get(CATALOG_PATH);
  }
  loadDefinition(definitionPath: string): Promise<unknown> {
    return this.#get(definitionPath);
  }
  #get(rel: string): Promise<unknown> {
    if (!Object.hasOwn(this.#files, rel)) return Promise.reject(new Error(`Eingebettete Datei fehlt: ${rel}`));
    return Promise.resolve(structuredClone(this.#files[rel]));
  }
}
