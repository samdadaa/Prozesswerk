import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import type { ProcessSource } from '../src/core/repository/index.ts';
import { EmbeddedProcessSource } from '../src/core/repository/index.ts';
import type { ProcessDefinition } from '../src/core/types/index.ts';
import { validateProcess } from '../src/core/validation/index.ts';

export const ROOT = join(import.meta.dirname, '..');
export const FIXTURE_DATA = join(ROOT, 'tests', 'fixtures', 'data');

export function readJson(path: string): unknown {
  return JSON.parse(readFileSync(path, 'utf8'));
}

export function fixtureProcessJson(): Record<string, unknown> {
  return readJson(join(FIXTURE_DATA, 'processes', 'fixture-branching.process.json')) as Record<string, unknown>;
}

/** Tiefe Kopie, damit Tests Daten gezielt beschädigen können. */
export function mutate<T = Record<string, any>>(fn: (d: T) => void, base: unknown = fixtureProcessJson()): T {
  const copy = structuredClone(base) as T;
  fn(copy);
  return copy;
}

export function fixtureProcess(): ProcessDefinition {
  const r = validateProcess(fixtureProcessJson());
  if (!r.ok || !r.value) throw new Error('Fixture ungültig');
  return r.value;
}

export function listJsonFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? listJsonFiles(p) : n.endsWith('.json') ? [p] : [];
  });
}

export function fixtureSource(): ProcessSource {
  const files: Record<string, unknown> = {};
  for (const sub of ['catalog', 'processes']) for (const f of listJsonFiles(join(FIXTURE_DATA, sub))) files[relative(FIXTURE_DATA, f)] = readJson(f);
  return new EmbeddedProcessSource(files);
}
