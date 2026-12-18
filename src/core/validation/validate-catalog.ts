import type { CatalogEntry, ProcessCatalog } from '../types/index.ts';
import { Collector, checkUnknownKeys, isObject, join, optStringArray, reqId, reqSchemaVersion, reqString } from './guards.ts';
import { hasErrors, type ValidationResult } from './issues.ts';

/** Relativer Pfad: kein Schema, kein führender Slash, kein "..", nur .json. */
export function isSafeRelativeJsonPath(p: string): boolean {
  return !/^[A-Za-z][A-Za-z0-9+.-]*:/.test(p) && !p.startsWith('/') && !p.startsWith('\\') && !p.includes('\\') && !p.split('/').includes('..') && p.endsWith('.json');
}

export function validateCatalog(input: unknown): ValidationResult<ProcessCatalog> {
  const c = new Collector();
  if (!isObject(input)) {
    c.error('invalid-type', '', 'Katalog muss ein Objekt sein.');
    return { ok: false, issues: c.issues };
  }
  checkUnknownKeys(c, input, ['$schema', 'schemaVersion', 'language', 'processes'], '');
  reqSchemaVersion(c, input, '');
  const language = reqString(c, input, 'language', '');
  const processes: CatalogEntry[] = [];
  if (!Array.isArray(input.processes)) c.error('invalid-type', 'processes', '"processes" muss eine Liste sein.');
  else {
    const seen = new Set<string>();
    input.processes.forEach((raw: unknown, i) => {
      const p = join('processes', i);
      if (!isObject(raw)) return c.error('invalid-type', p, 'Katalogeintrag muss ein Objekt sein.');
      checkUnknownKeys(c, raw, ['processId', 'name', 'category', 'summary', 'tags', 'definition'], p);
      const processId = reqId(c, raw, 'processId', p);
      const name = reqString(c, raw, 'name', p);
      const category = reqString(c, raw, 'category', p);
      const summary = reqString(c, raw, 'summary', p);
      const tags = optStringArray(c, raw, 'tags', p);
      if (raw.tags === undefined) c.error('missing-property', join(p, 'tags'), 'Pflichtfeld "tags" fehlt (leere Liste erlaubt).');
      const definition = reqString(c, raw, 'definition', p);
      if (definition !== undefined && !isSafeRelativeJsonPath(definition))
        c.error('invalid-definition-path', join(p, 'definition'), `"${definition}" muss ein relativer .json-Pfad ohne ".." und ohne Schema sein.`);
      if (processId !== undefined) {
        if (seen.has(processId)) c.error('duplicate-process-id', join(p, 'processId'), `processId "${processId}" ist nicht eindeutig.`);
        seen.add(processId);
      }
      if (processId && name && category && summary && tags && definition) processes.push({ processId, name, category, summary, tags, definition });
    });
  }
  if (!hasErrors(c.issues) && language) return { ok: true, value: { schemaVersion: 1, language, processes }, issues: c.issues };
  return { ok: false, issues: c.issues };
}
