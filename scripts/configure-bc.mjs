// Rendert platform/business-central/app.json aus app.template.json.
// Absichtlich OHNE Standardwerte: Zielversion, Publisher, GUID und ID-Bereich müssen bewusst bestätigt werden.
//   node scripts/configure-bc.mjs --id <guid> --publisher <name> --platform 27.0.0.0 --application 27.0.0.0 --runtime 16.0 --idFrom 50100 --idTo 50149
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'platform', 'business-central');
const args = Object.fromEntries(process.argv.slice(2).reduce((acc, a, i, all) => (a.startsWith('--') ? [...acc, [a.slice(2), all[i + 1]]] : acc), []));
const need = ['id', 'publisher', 'platform', 'application', 'runtime', 'idFrom', 'idTo'];
const missing = need.filter((k) => !args[k] || args[k].startsWith('--'));
if (missing.length) {
  console.error(`Fehlende, zu bestätigende Angaben: ${missing.map((m) => `--${m}`).join(' ')}\nSiehe platform/business-central/README.md. Es werden bewusst keine Standardwerte erfunden.`);
  process.exit(1);
}
const guid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ver = /^\d+\.\d+(\.\d+(\.\d+)?)?$/;
const from = Number(args.idFrom);
const to = Number(args.idTo);
const errors = [];
if (!guid.test(args.id)) errors.push('--id ist keine GUID');
for (const k of ['platform', 'application', 'runtime']) if (!ver.test(args[k])) errors.push(`--${k} ist keine Version`);
if (!Number.isInteger(from) || !Number.isInteger(to) || from > to) errors.push('ID-Bereich ungültig');
// Objekt-IDs im AL-Code prüfen: müssen im bestätigten Bereich liegen
const alIds = [...readFileSync(join(dir, 'src', 'Pages', 'ProzesswerkPage.Page.al'), 'utf8').matchAll(/^page (\d+) /gm)].map((m) => Number(m[1]));
for (const id of alIds) if (id < from || id > to) errors.push(`AL-Objekt-ID ${id} liegt außerhalb des Bereichs ${from}-${to} (im AL-Code anpassen)`);
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}

let t = readFileSync(join(dir, 'app.template.json'), 'utf8');
t = t.replace('{{APP_ID_GUID}}', args.id).replace('{{PUBLISHER}}', args.publisher).replace('{{PLATFORM_VERSION}}', args.platform).replace('{{APPLICATION_VERSION}}', args.application).replace('{{RUNTIME_VERSION}}', args.runtime);
const json = JSON.parse(t);
delete json._hinweis;
json.idRanges = [{ from, to }];
writeFileSync(join(dir, 'app.json'), `${JSON.stringify(json, null, 2)}\n`);
console.log('app.json geschrieben. Kompilieren mit AL-Sprache-Erweiterung bzw. alc (siehe README).');
