import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

/** Build-Ziele. 'dev' = Vite-Dev-Server. */
type Target = 'dev' | 'pages' | 'offline' | 'bc';

const ROOT = import.meta.dirname;
const OUT = { pages: 'dist/pages', offline: 'dist/offline', bc: 'dist/bc' } as const;

function listJson(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = join(dir, d.name);
    return d.isDirectory() ? listJson(p) : d.name.endsWith('.json') && statSync(p).isFile() ? [p] : [];
  });
}

const sha256 = (s: string): string => `'sha256-${createHash('sha256').update(s).digest('base64')}'`;

function csp(scriptSrc: string): string {
  return [
    "default-src 'none'",
    `script-src ${scriptSrc}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self' data:",
    "connect-src 'self'",
    "base-uri 'none'",
    "form-action 'none'",
  ].join('; ');
}

/**
 * Ziel-spezifische Nachbearbeitung ohne Zusatzabhängigkeit:
 *  - pages: kopiert data/ (Katalog + Prozesse, ohne Schema) nach dist/pages/data/ (per fetch geladen)
 *  - offline: inlined JS/CSS in EINE Datei (file://-tauglich, keine externen Requests), Daten sind eingebettet
 *  - pages/offline: setzt eine strikte Content-Security-Policy (Inline-Skript per Hash erlaubt)
 */
function prozesswerkPlugin(target: Target): Plugin {
  return {
    name: 'prozesswerk-target',
    apply: 'build',
    enforce: 'post',
    generateBundle(_opts, bundle) {
      if (target === 'pages') {
        for (const sub of ['catalog', 'processes']) {
          const dir = resolve(ROOT, 'data', sub);
          for (const file of listJson(dir)) {
            this.emitFile({ type: 'asset', fileName: `data/${relative(resolve(ROOT, 'data'), file).split('\\').join('/')}`, source: readFileSync(file) });
          }
        }
      }
      const htmlAsset = bundle['index.html'];
      if (!htmlAsset || htmlAsset.type !== 'asset') return;
      let html = String(htmlAsset.source);
      let scriptSrc = "'self'";
      if (target === 'offline') {
        const hashes: string[] = [];
        html = html.replace(/<link rel="stylesheet"[^>]*href="\.\/([^"]+)"[^>]*>/g, (_m, file: string) => {
          const css = bundle[file];
          if (css?.type !== 'asset') throw new Error(`CSS-Asset fehlt: ${file}`);
          delete bundle[file];
          return `<style>${String(css.source)}</style>`;
        });
        html = html.replace(/<script type="module"[^>]*src="\.\/([^"]+)"[^>]*><\/script>/g, (_m, file: string) => {
          const chunk = bundle[file];
          if (chunk?.type !== 'chunk') throw new Error(`JS-Chunk fehlt: ${file}`);
          delete bundle[file];
          const code = chunk.code.replace(/<\/script/gi, '<\\/script');
          hashes.push(sha256(code));
          return `<script type="module">${code}</script>`;
        });
        scriptSrc = hashes.join(' ');
        // Verbleibende Asset-Dateien (z. B. Bilder) würden nicht mehr referenziert -> nur hasher-/inline-fähige erlaubt.
        const leftovers = Object.keys(bundle).filter((k) => k !== 'index.html');
        if (leftovers.length) throw new Error(`Offline-Build enthält nicht eingebettete Dateien: ${leftovers.join(', ')}`);
      }
      const meta = '<meta charset="utf-8" />';
      if (!html.includes(meta)) throw new Error('index.html muss <meta charset="utf-8" /> enthalten.');
      html = html.replace(meta, `${meta}\n    <meta http-equiv="Content-Security-Policy" content="${csp(scriptSrc)}" />`);
      if (target === 'offline') {
        delete bundle['index.html'];
        this.emitFile({ type: 'asset', fileName: 'prozesswerk.html', source: html });
      } else htmlAsset.source = html;
    },
  };
}

const VIRTUAL_ID = 'virtual:pw-embedded-data';

/** Stellt data/ (Katalog + Prozesse, ohne Schema) als Modul bereit – eingebettet oder null. */
function embeddedDataPlugin(embed: boolean): Plugin {
  return {
    name: 'prozesswerk-embedded-data',
    resolveId: (id) => (id === VIRTUAL_ID ? `\0${VIRTUAL_ID}` : undefined),
    load(id) {
      if (id !== `\0${VIRTUAL_ID}`) return undefined;
      if (!embed) return 'export const embeddedFiles = null;';
      const dataRoot = resolve(ROOT, 'data');
      const files: Record<string, unknown> = {};
      for (const sub of ['catalog', 'processes']) {
        for (const file of listJson(resolve(dataRoot, sub))) {
          this.addWatchFile(file);
          files[relative(dataRoot, file).split('\\').join('/')] = JSON.parse(readFileSync(file, 'utf8'));
        }
      }
      return `export const embeddedFiles = ${JSON.stringify(files)};`;
    },
  };
}

export default defineConfig(({ mode }) => {
  const target: Target = mode === 'pages' || mode === 'offline' || mode === 'bc' ? mode : 'dev';
  const embedded = target === 'offline' || target === 'bc';
  return {
    base: './', // relative Pfade: Unterpfad-fähig, keine Domain-Wurzel
    publicDir: false,
    plugins: [embeddedDataPlugin(embedded), prozesswerkPlugin(target)],
    build: {
      outDir: target === 'dev' ? 'dist/dev' : OUT[target],
      emptyOutDir: true,
      target: 'es2022',
      cssCodeSplit: false,
      assetsInlineLimit: target === 'offline' ? Number.MAX_SAFE_INTEGER : 4096,
      sourcemap: false,
      ...(target === 'bc'
        ? {
            lib: {
              entry: resolve(ROOT, 'src/app/main-bc.ts'),
              name: 'Prozesswerk',
              formats: ['iife' as const],
              fileName: () => 'prozesswerk.js',
              cssFileName: 'prozesswerk',
            },
          }
        : {}),
      rollupOptions: { output: { inlineDynamicImports: true } },
    },
    server: { fs: { allow: [ROOT] } },
  };
});
