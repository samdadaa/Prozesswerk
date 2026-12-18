import { embeddedFiles } from 'virtual:pw-embedded-data';
import { EmbeddedProcessSource, FetchProcessSource, type ProcessSource } from '../core/repository/index.ts';

/**
 * Datenquelle gemäß Build-Ziel (siehe vite.config.ts):
 *  - pages/dev: `embeddedFiles` ist null -> Daten werden per fetch relativ zum Dokument geladen (dynamisch).
 *  - offline/bc: data/ ist zur Buildzeit eingebettet -> keine Netzwerk-/Dateizugriffe zur Laufzeit.
 * `dataBaseUrl` überschreibt nur den Fetch-Modus (Dev-Fixture).
 */
export function createDefaultSource(dataBaseUrl?: string): ProcessSource {
  if (embeddedFiles) return new EmbeddedProcessSource(embeddedFiles);
  return new FetchProcessSource(dataBaseUrl ?? new URL('data/', document.baseURI).href);
}
