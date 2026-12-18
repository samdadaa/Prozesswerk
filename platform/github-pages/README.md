# GitHub Pages

Ziel: statische Website unter einem Repository-Unterpfad (`https://<user>.github.io/<repo>/`) oder als eigene Website.

- Artefakt: `dist/pages/` (`npm run build:pages` bzw. `npm run build`). `index.html` + `assets/` + `data/` (Katalog und Prozesse, per `fetch` relativ geladen).
- Alle Pfade sind relativ (`base: './'`); Navigation per Hash (`#/process/<id>[/<szenario>]`), also keine serverseitigen Routen nötig.
- `npm run verify:dist` liefert das Artefakt unter dem simulierten Unterpfad `/sub/prozesswerk/` aus und lädt es in einem Headless-Browser.
- CI: `.github/workflows/ci.yml` prüft und baut (inkl. Artefakt-Upload als Workflow-Artefakt). **Es gibt bewusst keinen Deploy-Workflow**: Veröffentlichung braucht die Freigabe des Benutzers. Zum Veröffentlichen später den Inhalt von `dist/pages/` auf Pages ausliefern (z. B. `actions/deploy-pages`) – nicht ohne Freigabe.
