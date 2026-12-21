/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Optional: Ziel des Rücklinks im Header (nur Web-Build; leer = kein Link). */
  readonly VITE_PORTFOLIO_URL?: string;
}

/** Vom Vite-Plugin (vite.config.ts) bereitgestellt: eingebettete Daten (offline/bc) oder null (pages/dev). */
declare module 'virtual:pw-embedded-data' {
  export const embeddedFiles: Readonly<Record<string, unknown>> | null;
}
