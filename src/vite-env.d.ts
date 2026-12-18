/// <reference types="vite/client" />

/** Vom Vite-Plugin (vite.config.ts) bereitgestellt: eingebettete Daten (offline/bc) oder null (pages/dev). */
declare module 'virtual:pw-embedded-data' {
  export const embeddedFiles: Readonly<Record<string, unknown>> | null;
}
