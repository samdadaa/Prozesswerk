# Prozesswerk

Interaktive, animierte Prozesslandkarte für Microsoft Dynamics 365 Business Central.

Prozesswerk erklärt Geschäftsprozesse visuell: Nutzer wählen einen Prozess aus, verfolgen dessen Schritte, Entscheidungen und Datenflüsse und verstehen die Auswirkungen in Business Central.

## Ziele
- Eine gemeinsame Webanwendung für GitHub Pages, lokale Nutzung und Business Central (JavaScript Control Add-in).
- Moderne, minimalistische, Fluent-inspirierte Benutzeroberfläche mit hochwertigen, funktionalen Animationen.
- Prozesse als versionierte, austauschbare JSON-Daten statt hartcodierter UI.
- Nutzung ohne Backend, Anmeldung, externe APIs oder KI-Laufzeitkosten.
- Read-only-Lern- und Visualisierungsanwendung: keine Buchungen oder Änderungen in BC ausführen.

## Start
Phase 1 (technisches Fundament) ist umgesetzt: Toolchain, Datenvertrag, Workflow-Kern, Host-Abstraktion, Build-Ziele und BC-Gerüst. Es gibt noch **keine fertige Oberfläche** – `src/ui/shell.ts` ist ein ungestylter technischer Einstieg; der Prozesskatalog (`data/catalog/catalog.json`) ist bewusst leer, bis GPT in Phase 2 die Workflows liefert.

Voraussetzung: Node.js ≥ 22.18 (getestet mit 24).
```bash
npm ci               # reproduzierbare Installation (Lockfile)
npm start            # Startpunkt zum Ausprobieren: öffnet den Browser mit der Test-Fixture (http://localhost:5173/)
npm run dev          # Dev-Server ohne Fixture (zeigt nur echte Prozesse aus data/); http://localhost:5173/?fixture#/process/fixture-branching zeigt die Test-Fixture
npm run check        # typecheck + lint + test + validate:data + build + verify:dist + verify:dev
```
1. Nächster Schritt: GPT, Phase 2 (PW-008 ff.) – Einstieg siehe `docs/HANDOFF.md`.
2. Danach Integration und Abnahme der Phase 3.

## Lokal ausprobieren
- `npm start`: Dev-Server, Browser öffnet die technische Shell mit der Test-Fixture (Weiter/Zurück/Entscheidung/Reset). Ohne `?fixture` erscheinen nur echte Prozesse aus `data/` (aktuell keine).
- Ohne Server: `npm run build:offline`, dann `dist/offline/prozesswerk.html` per Doppelklick öffnen.

## Neue Prozesse in BC
Prozess-JSON unter `data/processes/…` ablegen und in `data/catalog/catalog.json` eintragen, dann `npm run build`. Die Daten werden ins BC-Bundle eingebettet (`platform/business-central/resources/`), die Page zeigt automatisch alle Katalogprozesse. Die AL-App muss danach neu gepackt und veröffentlicht werden; am AL-Code ändert sich nichts.

## Befehle
| Befehl | Zweck |
| --- | --- |
| `npm run dev` | Vite-Dev-Server (`?fixture` lädt die Test-Fixture, nur im Dev) |
| `npm run typecheck` / `lint` / `test` | TypeScript strict, ESLint, Vitest |
| `npm run validate:data` | Katalog + Prozesse unter `data/` gegen den Vertrag prüfen (`node scripts/validate-data.mjs <dir>` für anderes Verzeichnis) |
| `npm run build` | alle Ziele nach `dist/pages`, `dist/offline`, `dist/bc` + BC-Ressourcenübergabe |
| `npm run build:pages` / `build:offline` / `build:bc` | einzelne Ziele |
| `npm run verify:dist` | Artefakte prüfen (relative Pfade, keine externen URLs, Unterpfad, file://, BC-Mock) |
| `npm run verify:dev` | Ende-zu-Ende-Smoke mit der Test-Fixture im Headless-Browser |

Die Browser-Smokes nutzen ein vorhandenes Chrome/Chromium (`CHROME_BIN`); ohne Browser werden sie als SKIPPED ausgewiesen, nicht als bestanden.

## Ziel-Builds
| Ziel | Ergebnis |
| --- | --- |
| GitHub Pages | `dist/pages/` – statische Website mit relativen Assetpfaden |
| Offline/Lokal | `dist/offline/prozesswerk.html` – eine eigenständige HTML-Datei |
| Business Central | `dist/bc/prozesswerk.{js,css}` → `platform/business-central/resources/` plus AL Control Add-in (siehe dortige README) |

Technologie: TypeScript (strict), Vite, HTML, CSS, JSON; keine Laufzeit-Abhängigkeiten. Die Render-/Animationsschicht ist als Schnittstelle definiert; die Bibliothekswahl trifft GPT in Phase 2.

## Dokumentation
- [Projektregeln](AGENTS.md)
- [Implementierungsplan](TODO.md)
- [Architektur](docs/ARCHITECTURE.md)
- [Prozessdaten-Konzept](docs/PROCESS-MODEL.md)
- [Gestaltungsauftrag](docs/UX-BRIEF.md)
- [Test- und Abnahmeplan](docs/QUALITY-GATES.md)
- [Architekturentscheidungen](docs/decisions/0001-phase-1-grundlagen.md)
- [Übergabe](docs/HANDOFF.md)
