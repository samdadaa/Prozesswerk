// Dev-Smoke: startet den Vite-Dev-Server und lädt die Test-Fixture (?fixture) im Headless-Browser.
// Prüft Katalog -> Prozess -> Workflow -> Renderer Ende-zu-Ende (ohne finales UI).
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';

const CHROME = [process.env.CHROME_BIN, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].filter(Boolean).find((p) => existsSync(p));
if (!CHROME) {
  console.log('verify:dev SKIPPED (kein Chrome/Chromium gefunden; CHROME_BIN setzen)');
  process.exit(0);
}
const server = await createServer({ server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const base = `http://127.0.0.1:${server.config.server.port ?? server.httpServer.address().port}/`;
const dump = (url) =>
  new Promise((res) => {
    const p = spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', `--user-data-dir=${mkdtempSync(join(tmpdir(), 'pw-dev-'))}`, '--virtual-time-budget=5000', '--dump-dom', url]);
    let out = '';
    p.stdout.on('data', (d) => (out += d));
    p.on('close', () => res(out));
  });
let failed = 0;
const check = (c, m) => (console.log(`  ${c ? 'ok  ' : 'FAIL'} ${m}`), c || failed++);
const overview = await dump(`${base}?fixture`);
check(/1 Prozess\(e\) im Katalog/.test(overview), 'Fixture-Katalog geladen (Übersicht)');
const detail = await dump(`${base}?fixture#/process/fixture-branching/via-y`);
check(/Schritt 1\/1: Start/.test(detail), 'Deep-Link wählt Fixture-Prozess, Workflow am Start');
check((detail.match(/data-node-id=/g) ?? []).length === 7, 'Platzhalter-Renderer zeigt alle 7 Knoten');
check(/aria-current="step"/.test(detail), 'aktueller Schritt markiert');
const bad = await dump(`${base}?fixture#/process/gibt-es-nicht`);
check(/Fehler \(process-data-invalid\)/.test(bad), 'unbekannter Prozess -> sichtbare Fehlermeldung');
await server.close();
if (failed) {
  console.error(`verify:dev FEHLGESCHLAGEN (${failed})`);
  process.exit(1);
}
console.log('verify:dev OK');
