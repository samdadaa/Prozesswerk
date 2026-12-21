# GitHub Pages

Ziel: statische Website unter einem Repository-Unterpfad (`https://<user>.github.io/<repo>/`) oder als eigene Website.

- Artefakt: `dist/pages/` (`npm run build:pages` bzw. `npm run build`). `index.html` + `assets/` + `data/` (Katalog und Prozesse, per `fetch` relativ geladen).
- Alle Pfade sind relativ (`base: './'`); Navigation per Hash (`#/process/<id>[/<szenario>]`), also keine serverseitigen Routen nötig.
- `npm run verify:dist` liefert das Artefakt unter dem simulierten Unterpfad `/sub/prozesswerk/` aus und lädt es in einem Headless-Browser.
- CI: `.github/workflows/ci.yml` prüft und baut (inkl. Artefakt-Upload als Workflow-Artefakt), ohne zu veröffentlichen.
- **Deployment:** `.github/workflows/pages.yml` baut `dist/pages` (typecheck, lint, test, validate:data, `build:pages`) und veröffentlicht per `actions/deploy-pages` bei Push auf `main` oder manuell (`workflow_dispatch`). Der Workflow läuft erst, wenn der Benutzer ihn pusht und Pages aktiviert hat.
- **Rücklink zum Portfolio:** Der Kern kennt kein Portfolio. Der Workflow setzt `VITE_PORTFOLIO_URL=https://samdadaa.github.io/`; nur dann zeigt `src/app/main-web.ts` einen dezenten Link „Portfolio“ im Header. Lokal, Offline-Datei und BC-Control-Add-in bleiben ohne Link. `VITE_PORTFOLIO_URL=<url> npm run build:pages && VITE_PORTFOLIO_URL=<url> npm run verify:dist` prüft den Link im Browser.

## Notwendige GitHub-Einstellungen

1. Repository → Settings → Pages → **Source: GitHub Actions**.
2. Zieladresse ist `https://samdadaa.github.io/Prozesswerk/`. GitHub Pages bildet den Pfad aus dem **Repository-Namen** und unterscheidet Groß-/Kleinschreibung: `…/prozesswerk/` liefert 404. Die Adresse ändert sich nur, wenn das Repository umbenannt wird (dann `app.url` im Portfolio anpassen). Die App selbst ist pfadunabhängig (relative Pfade).
3. Das Repository muss für den kostenlosen Pages-Betrieb öffentlich sein (oder der Plan Pages für private Repos erlauben).
4. Optional Settings → Environments → `github-pages`: Branch-Regel `main` ist Standard.
