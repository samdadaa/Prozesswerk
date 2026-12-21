// Prüft die gebauten Artefakte (dist/): relative Pfade, keine externen Abhängigkeiten,
// Betrieb unter simuliertem Unterpfad, file://-Betrieb ohne Netzwerk, BC-Bundle gegen simulierte BC-Brücke.
// Browser-Smoke-Tests nutzen ein vorhandenes Chrome/Chromium (CHROME_BIN); ohne Browser werden sie als SKIPPED gemeldet.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const failures = [];
const skipped = [];
const ok = (m) => console.log(`  ok   ${m}`);
const fail = (m) => (failures.push(m), console.error(`  FAIL ${m}`));
const check = (cond, m) => (cond ? ok(m) : fail(m));

const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
const read = (p) => readFileSync(p, 'utf8');

// Externe Referenzen: absolute URLs außer XML-Namespaces und Microsoft-Learn-Dokumentationslinks.
// samdadaa.github.io ist der optionale Rücklink zum Portfolio (Pages-Build, VITE_PORTFOLIO_URL).
// Beide sind reine Navigationsziele (<a>, vom Validator auf https://learn.microsoft.com/ beschränkt);
// die CSP erlaubt weiterhin keinerlei Ressourcen- oder Netzwerkzugriffe dorthin.
function externalRefs(text) {
  return (text.match(/(?:https?:)?\/\/[A-Za-z0-9.-]+\.[A-Za-z]{2,}[^\s"'`)<>]*/g) ?? []).filter(
    (u) => !/^https?:\/\/(www\.w3\.org|json-schema\.org|learn\.microsoft\.com|samdadaa\.github\.io)\b/.test(u) && !u.startsWith('//#'),
  );
}

const CHROME = [process.env.CHROME_BIN, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser']
  .filter(Boolean)
  .find((p) => existsSync(p));

// Asynchron (spawn statt spawnSync), damit der lokale Testserver währenddessen antworten kann.
function dumpDom(url) {
  const profile = mkdtempSync(join(tmpdir(), 'pw-chrome-'));
  return new Promise((resolveP) => {
    const p = spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', `--user-data-dir=${profile}`, '--virtual-time-budget=4000', '--dump-dom', url]);
    let dom = '';
    p.stdout.on('data', (d) => (dom += d));
    const timer = setTimeout(() => p.kill(), 60000);
    p.on('close', () => (clearTimeout(timer), resolveP({ dom })));
  });
}

// ---- pages -----------------------------------------------------------------
console.log('\n[pages]');
{
  const dir = join(dist, 'pages');
  const html = read(join(dir, 'index.html'));
  const refs = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map((m) => m[1]);
  check(refs.length > 0 && refs.every((r) => r.startsWith('./')), `alle Asset-Referenzen relativ (${refs.join(', ')})`);
  check(html.includes('Content-Security-Policy'), 'CSP-Meta gesetzt');
  const files = walk(dir);
  const ext = files.flatMap((f) => (/\.(html|js|css|json)$/.test(f) ? externalRefs(read(f)).map((u) => `${f.slice(dir.length)}: ${u}`) : []));
  check(ext.length === 0, `keine externen URLs${ext.length ? `: ${ext.join('; ')}` : ''}`);
  check(existsSync(join(dir, 'data', 'catalog', 'catalog.json')), 'data/catalog/catalog.json vorhanden');
  check(!existsSync(join(dir, 'data', 'schema')), 'Schema nicht ausgeliefert');

  // Unterpfad-Simulation: Auslieferung unter /sub/prozesswerk/ (GitHub-Pages-Repo-Pfad)
  const prefix = '/sub/prozesswerk/';
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
  const served = [];
  const server = createServer((req, res) => {
    const u = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    served.push(u);
    if (!u.startsWith(prefix)) return (res.writeHead(404), res.end());
    const rel = normalize(u.slice(prefix.length) || 'index.html').replace(/^(\.\.[/\\])+/, '');
    const p = join(dir, rel.endsWith('/') ? `${rel}index.html` : rel);
    if (!p.startsWith(dir) || !existsSync(p) || !statSync(p).isFile()) return (res.writeHead(404), res.end());
    res.writeHead(200, { 'content-type': types[extname(p)] ?? 'application/octet-stream' });
    res.end(readFileSync(p));
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}${prefix}`;
  try {
    for (const r of [...refs.map((x) => x.slice(2)), 'data/catalog/catalog.json']) {
      const res = await fetch(base + r);
      check(res.status === 200, `Unterpfad: ${prefix}${r} -> ${res.status}`);
    }
    if (CHROME) {
      const { dom } = await dumpDom(base);
      check(/class="count"[^>]*>\d+ Prozesse?</.test(dom), 'Browser unter Unterpfad: App startet, Katalog per fetch geladen');
      check(!served.some((u) => !u.startsWith(prefix) && u !== '/favicon.ico'), 'Browser unter Unterpfad: keine Requests außerhalb des Unterpfads');
      // Rücklink nur, wenn der Build mit VITE_PORTFOLIO_URL erzeugt wurde (Pages-Deployment); sonst darf er nicht erscheinen.
      const portfolio = process.env.VITE_PORTFOLIO_URL;
      const hasBack = /class="backlink"/.test(dom);
      check(portfolio ? hasBack && dom.includes(`href="${portfolio}"`) : !hasBack, portfolio ? `Browser: Rücklink zeigt auf ${portfolio}` : 'Browser: ohne VITE_PORTFOLIO_URL kein Rücklink');
    } else skipped.push('pages-Browser-Smoke (kein Chrome gefunden)');
  } finally {
    server.close();
  }
}

// ---- offline ---------------------------------------------------------------
console.log('\n[offline]');
{
  const dir = join(dist, 'offline');
  const files = readdirSync(dir);
  check(files.length === 1 && files[0] === 'prozesswerk.html', `genau eine Datei (${files.join(', ')})`);
  const html = read(join(dir, 'prozesswerk.html'));
  check(!/\s(?:src|href)=/.test(html), 'keine src/href-Referenzen (alles eingebettet)');
  check(externalRefs(html).length === 0, `keine externen URLs ${externalRefs(html).join(', ')}`);
  check(html.includes("script-src 'sha256-"), 'CSP mit Skript-Hash');
  if (CHROME) {
    const { dom } = await dumpDom(pathToFileURL(join(dir, 'prozesswerk.html')).href);
    check(/class="count"[^>]*>\d+ Prozesse?</.test(dom), 'Browser file://: App startet ohne Server/Netzwerk');
  } else skipped.push('offline-Browser-Smoke (kein Chrome gefunden)');
}

// ---- bc --------------------------------------------------------------------
console.log('\n[bc]');
{
  const dir = join(dist, 'bc');
  check(existsSync(join(dir, 'prozesswerk.js')) && existsSync(join(dir, 'prozesswerk.css')), 'prozesswerk.js/.css vorhanden');
  const js = read(join(dir, 'prozesswerk.js'));
  check(externalRefs(js).length === 0, 'keine externen URLs');
  const res = join(root, 'platform', 'business-central', 'resources');
  for (const f of ['prozesswerk.js', 'prozesswerk.css', 'startup.js']) check(existsSync(join(res, f)), `AL-Ressource ${f} vorhanden`);
  if (existsSync(join(res, 'prozesswerk.js'))) check(read(join(res, 'prozesswerk.js')) === js, 'AL-Ressource identisch mit dist/bc (keine Duplikat-Abweichung)');
  if (CHROME) {
    // Simulierte BC-Laufzeit: Container #controlAddIn, InvokeExtensibilityMethod-Stub, echtes startup.js.
    const tmp = mkdtempSync(join(tmpdir(), 'pw-bc-'));
    const harness = `<!doctype html><meta charset="utf-8"><div id="controlAddIn"></div><pre id="log"></pre>
<script>window.__calls=[];window.Microsoft={Dynamics:{NAV:{InvokeExtensibilityMethod:function(n,a){window.__calls.push(n+'('+JSON.stringify(a)+')');}}}};</script>
<link rel="stylesheet" href="${pathToFileURL(join(res, 'prozesswerk.css')).href}">
<script src="${pathToFileURL(join(res, 'prozesswerk.js')).href}"></script>
<script src="${pathToFileURL(join(res, 'startup.js')).href}"></script>
<script>setTimeout(function(){window.Initialize('{"theme":"dark"}');},300);
setTimeout(function(){document.getElementById('log').textContent='BC-CALLS:'+window.__calls.join('|')+' THEME:'+document.documentElement.dataset.theme;},1500);</script>`;
    const file = join(tmp, 'bc-harness.html');
    writeFileSync(file, harness);
    const { dom } = await dumpDom(pathToFileURL(file).href);
    check(dom.includes('ControlReady([])'), 'BC-Mock: Event ControlReady an AL gemeldet');
    check(dom.includes('THEME:dark'), 'BC-Mock: Initialize(JSON) aus AL setzt Theme');
  } else skipped.push('bc-Browser-Smoke (kein Chrome gefunden)');
}

console.log('');
for (const s of skipped) console.log(`  SKIPPED ${s}`);
if (failures.length) {
  console.error(`\nverify:dist FEHLGESCHLAGEN (${failures.length})`);
  process.exit(1);
}
console.log(`verify:dist OK${skipped.length ? ` (mit ${skipped.length} übersprungenen Prüfungen)` : ''}`);
