import type { ValidationIssue } from './issues.ts';

export type Json = Record<string, unknown>;

export class Collector {
  readonly issues: ValidationIssue[] = [];
  error(code: string, path: string, message: string): void {
    this.issues.push({ severity: 'error', code, path, message });
  }
  warn(code: string, path: string, message: string): void {
    this.issues.push({ severity: 'warning', code, path, message });
  }
}

export function isObject(v: unknown): v is Json {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/** ID-Format: Buchstabe am Anfang, dann Buchstaben/Ziffern/._- (max. 64). */
export const ID_PATTERN = /^[A-Za-z][A-Za-z0-9._-]{0,63}$/;

export function checkUnknownKeys(c: Collector, obj: Json, allowed: readonly string[], path: string): void {
  for (const key of Object.keys(obj)) {
    if (!allowed.includes(key)) c.error('unknown-property', join(path, key), `Unbekannte Eigenschaft "${key}".`);
  }
}

export function join(path: string, key: string | number): string {
  return typeof key === 'number' ? `${path}[${key}]` : path ? `${path}.${key}` : key;
}

export function reqString(c: Collector, obj: Json, key: string, path: string): string | undefined {
  const v = obj[key];
  if (v === undefined) {
    c.error('missing-property', join(path, key), `Pflichtfeld "${key}" fehlt.`);
    return undefined;
  }
  if (typeof v !== 'string' || v.trim() === '') {
    c.error('invalid-type', join(path, key), `"${key}" muss ein nicht leerer Text sein.`);
    return undefined;
  }
  return v;
}

export function optString(c: Collector, obj: Json, key: string, path: string): string | undefined {
  if (obj[key] === undefined) return undefined;
  return reqString(c, obj, key, path);
}

export function optBoolean(c: Collector, obj: Json, key: string, path: string): boolean | undefined {
  const v = obj[key];
  if (v === undefined) return undefined;
  if (typeof v !== 'boolean') {
    c.error('invalid-type', join(path, key), `"${key}" muss true oder false sein.`);
    return undefined;
  }
  return v;
}

export function optStringArray(c: Collector, obj: Json, key: string, path: string): string[] | undefined {
  const v = obj[key];
  if (v === undefined) return undefined;
  if (!Array.isArray(v)) {
    c.error('invalid-type', join(path, key), `"${key}" muss eine Liste sein.`);
    return undefined;
  }
  const out: string[] = [];
  v.forEach((item, i) => {
    if (typeof item !== 'string' || item.trim() === '') {
      c.error('invalid-type', join(join(path, key), i), 'Eintrag muss ein nicht leerer Text sein.');
    } else out.push(item);
  });
  return out;
}

export function reqId(c: Collector, obj: Json, key: string, path: string): string | undefined {
  const v = reqString(c, obj, key, path);
  if (v !== undefined && !ID_PATTERN.test(v)) {
    c.error('invalid-id', join(path, key), `"${v}" ist keine gültige ID (Buchstabe, dann Buchstaben/Ziffern/._-, max. 64 Zeichen).`);
    return undefined;
  }
  return v;
}

export function reqSchemaVersion(c: Collector, obj: Json, path: string): void {
  if (obj.schemaVersion !== 1) {
    c.error('unsupported-schema-version', join(path, 'schemaVersion'), `schemaVersion muss 1 sein (gefunden: ${JSON.stringify(obj.schemaVersion)}).`);
  }
}
