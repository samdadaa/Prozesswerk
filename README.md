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
Die Prozessübersicht enthält 52 Prozesse. Die drei [geprüften Lernabläufe](docs/PHASE-2.md) zu Verkauf, Einkauf und Zahlungseingang stehen am Anfang. Die Integration und finale Abnahme in Phase 3 stehen aus.

Voraussetzung: Node.js ≥ 22.18 (getestet mit 24).
```bash
npm ci               # reproduzierbare Installation (Lockfile)
npm start            # Startpunkt zum Ausprobieren: öffnet die Prozessübersicht (http://localhost:5173/)
npm run dev          # Dev-Server ohne Fixture (zeigt nur echte Prozesse aus data/); http://localhost:5173/?fixture#/process/fixture-branching zeigt die Test-Fixture
npm run check        # typecheck + lint + test + validate:data + build + verify:dist + verify:dev
```


## Lokal ausprobieren
- `npm start`: Prozess suchen oder nach Modul filtern, öffnen und mit „Abspielen“ oder „Weiter“ durchlaufen. An einer Entscheidung den Pfad im Diagramm oder im Detailbereich wählen.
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
| `npm run verify:dev` | Fixture und drei Lernabläufe in Chrome mit Screenshots |

Die Browser-Smokes nutzen ein vorhandenes Chrome/Chromium (`CHROME_BIN`); ohne Browser werden sie als SKIPPED ausgewiesen, nicht als bestanden.

## Ziel-Builds
| Ziel | Ergebnis |
| --- | --- |
| GitHub Pages | `dist/pages/` – statische Website mit relativen Assetpfaden |
| Offline/Lokal | `dist/offline/prozesswerk.html` – eine eigenständige HTML-Datei |
| Business Central | `dist/bc/prozesswerk.{js,css}` → `platform/business-central/resources/` plus AL Control Add-in (siehe dortige README) |

Technologie: TypeScript (strict), Vite, HTML, CSS, JSON; keine Laufzeit-Abhängigkeiten. Die Ansicht verwendet HTML, SVG und die Web Animations API.

## Wissensbereich
In der Transportleiste öffnet **Wissen** einen Bereich mit Fachwissen zum aktuellen Schritt (links/rechts, Breite einstellbar, animierter Aufbau abschaltbar). Referenzartikel gibt es für Angebot bis Zahlung, Direkte Verkaufsrechnung und Mandant einrichten; andere Prozesse zeigen eine Kurzinfo. Autorenleitfaden: [docs/KNOWLEDGE.md](docs/KNOWLEDGE.md).

## Dokumentation
- [Projektregeln](AGENTS.md)
- [Implementierungsplan](TODO.md)
- [Architektur](docs/ARCHITECTURE.md)
- [Prozessdaten-Konzept](docs/PROCESS-MODEL.md)
- [Gestaltungsauftrag](docs/UX-BRIEF.md)
- [Test- und Abnahmeplan](docs/QUALITY-GATES.md)
- [Wissensartikel (Autorenleitfaden)](docs/KNOWLEDGE.md)
- [Architekturentscheidungen](docs/decisions/0001-phase-1-grundlagen.md), [0003 Wissensbereich](docs/decisions/0003-wissensbereich.md)
- [Übergabe](docs/HANDOFF.md)
