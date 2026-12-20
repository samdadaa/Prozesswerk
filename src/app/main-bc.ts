import '../styles/base.css';
import '../styles/knowledge.css';
import { BusinessCentralHost, realBcBridge } from '../hosts/business-central/bc-host.ts';
import { mountShell } from '../ui/shell.ts';
import { createApp } from './app.ts';
import { createDefaultSource } from './data-source.ts';

/**
 * Einstieg für das BC-Control-Add-in. Wird aus dem AL-StartupScript (platform/business-central/
 * resources/startup.js) aufgerufen: `Prozesswerk.bootBusinessCentral()`.
 * BC stellt im Add-in-Frame ein Container-Element mit der ID "controlAddIn" bereit.
 */
export function bootBusinessCentral(container: HTMLElement | null = document.getElementById('controlAddIn')): void {
  if (!container) throw new Error('Container #controlAddIn nicht gefunden.');
  const source = createDefaultSource();
  const app = createApp({ source, host: new BusinessCentralHost(realBcBridge()) });
  mountShell(container, app);
}
