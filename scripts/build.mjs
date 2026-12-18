// Baut alle Web-Artefakte reproduzierbar: pages, offline, bc (+ Übergabe der BC-Ressourcen).
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const vite = join(root, 'node_modules', 'vite', 'bin', 'vite.js');

rmSync(join(root, 'dist'), { recursive: true, force: true });
for (const mode of ['pages', 'offline', 'bc']) {
  console.log(`\n=== build: ${mode} ===`);
  const r = spawnSync(process.execPath, [vite, 'build', '--mode', mode], { cwd: root, stdio: 'inherit' });
  if (r.status !== 0) process.exit(r.status ?? 1);
}

// BC: gebündelte Ressourcen in das AL-Projekt übergeben (generiert, nicht eingecheckt).
const res = join(root, 'platform', 'business-central', 'resources');
mkdirSync(res, { recursive: true });
for (const f of ['prozesswerk.js', 'prozesswerk.css']) copyFileSync(join(root, 'dist', 'bc', f), join(res, f));
console.log('\nBC-Ressourcen übergeben:', res);
