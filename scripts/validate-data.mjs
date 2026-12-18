// Validiert data/ (Katalog + alle Prozessdefinitionen) mit denselben Regeln wie die Laufzeit.
// Nutzt Node-Type-Stripping, um src/core direkt zu importieren (kein Extra-Tool).
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ProcessRepository } from '../src/core/repository/repository.ts';
import { CATALOG_PATH } from '../src/core/repository/source.ts';

const dataRoot = process.argv[2] ?? join(dirname(fileURLToPath(import.meta.url)), '..', 'data');
const source = {
  loadCatalog: () => read(CATALOG_PATH),
  loadDefinition: (p) => read(p),
};
async function read(rel) {
  return JSON.parse(await readFile(join(dataRoot, rel), 'utf8'));
}

const repo = new ProcessRepository(source);
const { ok, errors } = await repo.validateAll();
const count = ok ? (await repo.listProcesses()).length : 0;
if (!ok) {
  for (const e of errors) console.error(e.message);
  console.error(`\nDatenvalidierung FEHLGESCHLAGEN (${errors.length} Fehler) in ${dataRoot}`);
  process.exit(1);
}
console.log(`Datenvalidierung OK: ${count} Prozess(e) in ${dataRoot}`);
