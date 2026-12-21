import '../styles/base.css';
import '../styles/knowledge.css';
import { StandaloneHost, browserEnv } from '../hosts/standalone/standalone-host.ts';
import { mountShell } from '../ui/shell.ts';
import { createApp } from './app.ts';
import { createDefaultSource } from './data-source.ts';
import faviconUrl from '../assets/favicon.png?inline';

/** Einstieg für GitHub Pages und Offline-Lokal (gleicher Code). */
async function main(): Promise<void> {
  const root = document.getElementById('app');
  if (!root) throw new Error('Mount-Element #app fehlt.');
  // Favicon als eingebettete Data-URL: funktioniert in allen Zielen ohne zusätzliche Datei.
  const link = document.createElement('link');
  link.rel = 'icon';
  link.type = 'image/png';
  link.href = faviconUrl;
  document.head.append(link);
  // Nur im Dev-Server: ?fixture lädt die Test-Fixture. Wird im Produktionsbuild entfernt.
  const dataBase = import.meta.env.DEV && new URLSearchParams(location.search).has('fixture')
    ? new URL('tests/fixtures/data/', document.baseURI).href
    : undefined;
  const source = createDefaultSource(dataBase);
  const app = createApp({ source, host: new StandaloneHost(browserEnv(import.meta.env.VITE_THEME_STORAGE_KEY)) });
  // Optionaler Rücklink (nur Deployment-Konfiguration, z. B. GitHub Pages): VITE_PORTFOLIO_URL beim Build setzen.
  const portfolio = import.meta.env.VITE_PORTFOLIO_URL;
  mountShell(root, app, portfolio ? { backLink: { label: 'Portfolio', url: portfolio } } : {});
}

main().catch((e: unknown) => {
  const root = document.getElementById('app');
  if (root) root.textContent = `Start fehlgeschlagen: ${e instanceof Error ? e.message : String(e)}`;
});
