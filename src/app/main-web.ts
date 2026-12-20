import '../styles/base.css';
import '../styles/knowledge.css';
import { StandaloneHost } from '../hosts/standalone/standalone-host.ts';
import { mountShell } from '../ui/shell.ts';
import { createApp } from './app.ts';
import { createDefaultSource } from './data-source.ts';

/** Einstieg für GitHub Pages und Offline-Lokal (gleicher Code). */
async function main(): Promise<void> {
  const root = document.getElementById('app');
  if (!root) throw new Error('Mount-Element #app fehlt.');
  // Nur im Dev-Server: ?fixture lädt die Test-Fixture. Wird im Produktionsbuild entfernt.
  const dataBase = import.meta.env.DEV && new URLSearchParams(location.search).has('fixture')
    ? new URL('tests/fixtures/data/', document.baseURI).href
    : undefined;
  const source = createDefaultSource(dataBase);
  const app = createApp({ source, host: new StandaloneHost() });
  mountShell(root, app);
}

main().catch((e: unknown) => {
  const root = document.getElementById('app');
  if (root) root.textContent = `Start fehlgeschlagen: ${e instanceof Error ? e.message : String(e)}`;
});
