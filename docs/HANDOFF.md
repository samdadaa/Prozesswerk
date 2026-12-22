# Agenten-Übergabe

## Aktueller Status
Phase 2 abgeschlossen am 18.12.2026. PW-008 bis PW-016 sind geprüft. [Prüfprotokoll mit Screenshots](PHASE-2.md) und [Entscheidungen](decisions/0002-phase-2.md). Als Nächstes folgt PW-017 bei Claude. Phase 3 ist offen.

## PW-021 – Wissensartikel der neuen Abläufe vertieft (GPT, 2026-12-22)

- Alle 118 Artikel der 22 neuen Abläufe unter `data/processes/` wurden ausgebaut. Einstiege enthalten fachlichen Kontext und Voraussetzungen, Arbeitsschritte konkrete Aktionen mit Fehlerbildern, Korrekturen oder Buchungsfolgen und Abschlüsse Prüflisten.
- Ergänzt wurden unter anderem Entscheidungsdiagramme zur Rechnungskorrektur, Belegketten für Inventur und Projekt-WIP und ausgeglichene Soll-/Haben-Beispiele für Anzahlung, Zahlung und Fremdwährungsregulierung.
- Weitere Dateien sind `data/sources.json`, `scripts/verify-dev.mjs`, `README.md`, `TODO.md`, `docs/KNOWLEDGE.md` und `docs/PROCESS-COVERAGE.md`. Datenvertrag v1 und Prozessgraphen bleiben gültig. Eine Migration ist nicht erforderlich.
- Die 36 in den vertieften Artikeln verlinkten Microsoft-Learn-Seiten lieferten HTTP 200. Beim Start mit `npm start` sind die Inhalte über **Wissen** am jeweiligen Schritt erreichbar. `npm run build` aktualisiert die Zielartefakte.
- Qualitätssicherung: `npm run check` bestanden mit 157 Vitest-Tests, allen drei Web-Builds und Chrome. Geprüft wurden das Entscheidungsdiagramm, das Soll-/Haben-Beispiel, die Quellen im Wissensbereich und das Layout aller 74 Prozesse bei 390 und 1366 px.
- Die BC-Sandbox-Prüfung sowie die vollständige redaktionelle Einzelprüfung älterer Artikel bleiben offen.

## PW-020 – Fachliche Erweiterung des Prozesskatalogs (GPT, 2026-12-22)

- 22 neue Abläufe in allen 16 Modulen und je eine gezielte Praxisprüfung in 52 bestehenden Workflows. Der Katalog umfasst 74 Prozesse, 447 Schritte mit Wissensartikeln, 380 Kanten und 15 Szenarien. Die [Abdeckung je Modul](PROCESS-COVERAGE.md) enthält Links zu den neuen Definitionen und offene Vertiefungen.
- Geändert wurden `data/processes/`, `data/catalog/catalog.json`, `data/sources.json`, `data/INTEGRATION.md`, `docs/PROCESS-COVERAGE.md`, `README.md`, `TODO.md` und `scripts/verify-dev.mjs`.
- Prozessvertrag v1, bestehende Prozess- und Szenario-IDs sowie Host-Schnittstellen bleiben gültig. Die relativen JSON-Schema-Verweise zeigen aus den Modulverzeichnissen auf `data/schema`. Eine Datenmigration ist nicht erforderlich.
- Ausschließlich Microsoft Learn für Business Central verwendet. Alle 149 verlinkten Zielseiten antworteten zum Prüfzeitpunkt mit HTTP 200. Der Abgleich betrifft die neuen Abläufe und die ergänzten Praxisprüfungen. Ältere Wissensabschnitte wurden nicht vollständig neu redigiert.
- Start mit `npm start`, Datenprüfung mit `npm run validate:data`, alle Zielartefakte mit `npm run build`, vollständige Prüfung mit `npm run check`.
- Qualitätssicherung: `npm run check` vollständig bestanden. 157 Vitest-Tests, Schema- und Laufzeitprüfung für alle 74 Definitionen, Builds für Pages, Offline und BC, Artefaktprüfung mit BC-Mock und Chrome-Layoutprüfung bei 390 und 1366 px. Der Browser-Test prüft beide neuen Rechnungskorrektur-Szenarien und den Verweis zur Verkaufsretoure.
- PW-017 (Claude), PW-018 (GPT) und PW-019 (Claude) bleiben separat offen. AL-Kompilierung und echte BC-Sandbox wurden nicht durchgeführt.

## UI-/Interaktions-Optimierung (Claude, auf ausdrückliche Benutzeranweisung, 2026-12-20)
Konzept, Illustrationen, Prozessdaten und Datenvertrag unverändert; keine Migration nötig.
- **Auswahl ≠ Fortschritt**: `workspace.ts` führt `played` (nur sequenziell verlassene Schritte: Abspielen/Weiter/Zweigwahl) getrennt vom ausgewählten Schritt (`wf.view.currentNode`). Direktes Anklicken (`select()`) pausiert, springt sofort (`goToNode`) und markiert nichts als abgespielt; Zurück entfernt, Reset leert; Ende erreicht markiert den letzten Schritt. Abspielen läuft ab dem gewählten Schritt weiter.
- **Schnittstellenänderung (additiv)**: `RendererHandle.update(view, transition?, progress?: RenderProgress)` (`src/visualization/types.ts`); ohne `progress` gilt das alte Verhalten. Knoten sind nie mehr `disabled`; `onNodeActivate` gilt für jeden Schritt. Neu: `src/workflows/numbering.ts` (`stepNumbers`, Nummern = Reihenfolge der Knoten in der Definition, gleich in Diagramm, Infobereich, Wissenspanel).
- **Wissenspanel**: `BUILD_SPEED = 3` (Sequencer + CSS-Staffelung), Sequencer nach `destroy` wirkungslos, Neuaufbau nur bei neuem Schlüssel (`Prozess:Schritt`), gelesene Artikel (`readKeys`, Seitenlaufzeit) erscheinen statisch, fixierter Kopf mit „Wissen · Schritt N“ + Schrittname (umbrechend), Button „Alles anzeigen“.
- **Layout**: einfarbiger Hintergrund (hell `#fff`, dunkel `#0f1a24`), Glow entfernt, Auswahl = petrolfarbene Fläche + Rahmen + Textfarbe (`--sel`, `--sel-bg`), Schrittnummern, Fortschrittsanzeige (`.meter`), Transportleiste immer sichtbar (`.work` ohne Mindesthöhe, `.pw` ohne Seiten-Scroll), Zoom-Werkzeuge im Diagramm, kompaktere Details, `overflow-wrap:break-word` + `hyphens` statt `anywhere`, Resize gebündelt per rAF, Tooltips an beschrifteten Schritten entfernt.
- **Tastatur**: Pfeile/Pos1/Ende bewegen Fokus zwischen Schritten, Enter/Leertaste wählt; Umschalt+←/→ = Zurück/Weiter, Leertaste = Abspielen/Pause (außerhalb von Buttons); Reduced Motion wie bisher (System + Host).
- **Tests (2026-12-20)**: `npm run check` grün: typecheck, lint, 156 Unit-Tests (+2 Sequencer), validate:data (52), build, verify:dist, verify:dev (neu: Auswahl vs. Fortschritt, schnelle Wechsel vor/zurück, Weiterspielen nach Auswahl, Tastatur, Panelkopf, Abbruch/Gelesen-Verhalten, Panel-Resize, Zoom, hell/dunkel, schmal, Reduced Motion). Screenshots: `test-results/selection-*.png`. Weiter nur Chrome geprüft; keine BC-Sandbox.
- **Offen**: Schrittnummern folgen der Knotenreihenfolge in der JSON (bei Verzweigungen ggf. nicht chronologisch); Firefox/Safari ungeprüft.

## Korrektur Wiedergabe und Layout-Stabilität (Claude, 2026-12-20)
- **Ursache**: Der Infobereich hatte inhaltsabhängige Höhe. Jeder Schrittwechsel änderte die Bühnenhöhe, der ResizeObserver löste Re-Layout/Zoom aus und `animation.cancel()` brach die Verbindungsanimation ab.
- **Layout**: Infobereich hat feste Höhe (`clamp(150px,24vh,220px)`, schmal 26vh) und scrollt intern; Fortschrittstext hat feste Breite. `graph.ts` `resize()` rechnet nur bei geänderter Border-Box des Arbeitsbereichs (nicht bei Scrollleisten/Inhalt) oder per Benutzeraktion (`force`: „Gesamten Prozess anzeigen“, Host-`resize`). Beim Schrittwechsel wird nur gescrollt, wenn der aktive Schritt nicht vollständig sichtbar ist.
- **Zustände getrennt**: Wiedergabe (`player`), manuelle Auswahl (`selected` im Workspace, Klasse `.selected`) und Layout (Renderer-Modell). Neu: `RenderProgress.selected`. Blaue Auswahl = eine gemeinsame Fläche hinter Illustration und Beschriftung (`.node.selected::before`, absolut, ohne Layoutwirkung); entfernt bei Abspielen, Weiter/Zurück, Reset und jeder Nicht-Klick-Bewegung. Aktueller Schritt (`aria-current`) zeigt nur noch Akzentfarbe, keinen Rahmen/Glow.
- **Tests**: `npm run check` grün (156 Unit, verify:dist, verify:dev). Neu in verify:dev: für linear, verzweigt und komplex (sales-direct-invoice, sales-quote-to-cash, planning-mrp, finance-customer-payment; teils mit offenem Wissenspanel) bleiben Positionen aller Schritte/Labels, Transportleiste, Infobereich, Zoom, Scroll und Transform während der Wiedergabe identisch; keine `.selected` bei Wiedergabe; Häkchen vorhanden; Auswahl verschiebt keinen Schritt; Infobereichshöhe über alle Schritte konstant.

## Prozessdaten angebunden (Claude, 2026-12-20)
- Alle 52 Katalogeinträge zeigen jetzt auf `data/processes/<modul>/<name>.json` (vollständige Fassungen mit Wissensartikeln für jeden Schritt). Das bisherige Duplikat `data/catalog/processes/` (Kurzfassungen) wurde entfernt. Knoten-/Kanten-IDs und Startknoten waren in allen 52 Dateien identisch, Szenario-/Snapshot-IDs bleiben gültig. Datenvertrag unverändert.
- Ablauf für neue Prozesse unverändert: Datei unter `data/processes/<modul>/` + Katalogeintrag (`definition: processes/...`), dann `npm run validate:data`.

## Wissensbereich (Claude, 2026-12-18)
Neuer optionaler Wissensbereich pro Prozessschritt; Leitfaden [KNOWLEDGE.md](KNOWLEDGE.md), Entscheidung [ADR 0003](decisions/0003-wissensbereich.md).
- **Datenvertrag** (additiv, `schemaVersion` 1): `node.knowledge` mit `lead`, `scope`, `reviewed`, `sections[]` (13 Arten), `sources[]`; 13 Blocktypen; sichere Inline-Syntax. Keine Migration nötig.
- **Neu**: `src/core/types/knowledge.ts`, `src/core/knowledge/`, `src/core/validation/{validate-knowledge,cross-links}.ts`, `src/knowledge/`, `src/styles/knowledge.css`, `tests/unit/knowledge.test.ts`. **Geändert**: Schema, `validate-process.ts`, `repository.ts` (Cross-Links), `workflows/{engine,controller}.ts` (`pathTo`, `goToNode`), `ui/views/workspace.ts` (+ `.main`-Wrapper), `ui/shell.ts`, `ui/components/dom.ts` (Icons), `styles/base.css`, `visualization/objects.ts` (`motifNames`), `scripts/verify-{dev,dist}.mjs`.
- **Inhalte**: Referenzartikel für alle Schritte von `sales-quote-to-cash` (v1.2.0), `sales-direct-invoice` (v1.1.0) und `setup-company` (v1.1.0). Die übrigen 49 Prozesse zeigen eine automatische Kurzinfo; **der Katalog wurde bewusst noch nicht erweitert** (erst nach Abnahme der Referenzen).
- **Tests**: `typecheck`, `lint`, `test` (154 grün), `validate:data` (52), `build`, `verify:dist`, `verify:dev` (inkl. Wissensbereich: Öffnen/Pausieren, Schrittwechsel, Seite, Breite per Tastatur/Ziehen, Vollbild, schmal, Kurzinfo). Renderzeit je Schritt ≈ 25–35 ms. BC-Bundle ≈ 253 kB (vorher 168 kB).
- **Offen/Einschränkungen**: Inhalte nicht live gegen Microsoft Learn abgeglichen (nur Wissen + bereits vorhandene Learn-URLs aus `data/sources.json`), Bezeichnungen können je BC-Version/Sprache abweichen; Fehlermeldungen sind als „sinngemäß“ (`exact:false`) markiert. Fachliche Redaktionsprüfung nötig. Weiterhin keine BC-Sandbox/AL-Kompilierung. Nur Chrome geprüft.
- `verify-dist` lässt `learn.microsoft.com` als Linkziel zu (Navigation, keine Ressourcenladung).
- **Nächste Schritte**: Referenzartikel redaktionell prüfen, danach Artikel für weitere Prozesse nach KNOWLEDGE.md ergänzen. PW-017/018/019 bleiben offen.

## Nachprüfung durch Claude (nach Abbruch von Codex wegen Nutzungslimit)
- Codex' letzter Layout-Fix (Abstände bei Verzweigungen) war unvollständig: `verify:dev` schlug bei `crm-opportunity` (1366 px) fehl, weil das Label „Verloren“ die Beschriftung des Knotens darüber um ca. 1,5 px überlappte. Behoben in `src/visualization/layout.ts` durch größeren Abstand der Zweig-Spuren (232 → 248 px). Die dreifache Verzweigung nebeneinander (z. B. `planning-mrp`) war bereits umgesetzt und wurde visuell bestätigt.
- Ergebnis nach Fix, vollständig ausgeführt: `typecheck`, `lint`, `test` (109 grün), `validate:data` (52 Prozesse), `build` (pages/offline/bc), `verify:dist` OK, `verify:dev` OK (Layout ohne Überlappungen für alle 52 Prozesse bei 390 und 1366 px).
- Bundle-Größe gewachsen (BC-JS ≈ 168 kB, Offline-HTML ≈ 179 kB, v. a. Prozessdaten und Illustrationen); weiterhin keine externen Abhängigkeiten.
- Weiterhin offen: PW-017 (CI-Lauf auf GitHub, BC-Sandbox/AL-Kompilierung), PW-018, PW-019. Fachliche Prüfung nur für 3 der 52 Prozesse (laut docs/PHASE-2.md).

## Änderungen in Phase 2
- UI und Design in `src/ui/shell.ts`, `src/ui/components/dom.ts`, `src/ui/views/workspace.ts`, `src/styles/base.css`.
- `src/visualization/{graph,layout,index}.ts` ersetzt den Outline-Platzhalter. `src/animation/{flow,playback}.ts` steuert Bewegung und Timer.
- `data/catalog/catalog.json` referenziert alle 52 vorhandenen Prozesse ab Datenwurzel. Unter `data/catalog/processes/` wurden nur `sales/quote-to-cash.json`, `purchase/order-to-payment.json` und `finance/customer-payment.json` auf 1.1.0 aktualisiert. Quellen in `data/sources.json`. Vertrag v1 und Host-API unverändert.
- `package.json`, Lockfile, `scripts/verify-dev.mjs`, Katalogselektor in `scripts/verify-dist.mjs`, `tests/unit/{phase2,validation}.test.ts`, Projektdokumentation und Screenshots.
- Nach `npm ci` öffnet `npm start` die Übersicht. `npm run dev` startet ohne Browser. Die Fixture bleibt über `?fixture#/process/fixture-branching` erreichbar.
- Erfolgreich ausgeführt wurden `npm run typecheck`, `npm run lint`, `npm run test` (108 Tests), `npm run validate:data` (52 Prozesse) und `npm run verify:dev` (Chrome, Screenshots unter test-results/).
- Für PW-017 bleiben `npm run build`, `npm run verify:dist`, CI und echte BC-Integration offen. Die früheren Build-Ergebnisse unten beziehen sich ausschließlich auf Phase 1. Keine Veröffentlichung.

## Historie der Phase 1

## Abgearbeitete Tickets
| Ticket | Ergebnis |
| --- | --- |
| PW-001 | ☑ Vite/TS-strict/ESLint/Vitest, Lockfile, technischer Einstieg |
| PW-002 | ☑ Typen, JSON Schema, Validierung, Repository, Test-Fixture mit Abzweigung |
| PW-003 | ☑ Workflow-Engine + Controller, Renderer-/Animationsschnittstellen |
| PW-004 | ☑ App-Bootstrap, Standalone-/BC-/Mock-Host |
| PW-005 | ☑ Ziele pages/offline/bc, Verifikation, CI-Workflow (ohne Deploy) |
| PW-006 | ☑ **mit Vorbehalt**: AL-Gerüst + Mock-Test; AL-Kompilierung/BC-Sandbox offen |
| PW-007 | ☑ Gates dokumentiert und ausgeführt, ADR, diese Übergabe |

## Datenverträge (Details: docs/PROCESS-MODEL.md, docs/decisions/0001-phase-1-grundlagen.md)
- `src/core/types/process.ts` ⇄ `data/schema/{process,catalog}.schema.json` ⇄ `src/core/validation`. Struktur wird von Schema **und** Code geprüft (Test stellt Übereinstimmung sicher), Semantik nur vom Code.
- Datenwurzel `data/`; Katalog `data/catalog/catalog.json`; `definition` = Pfad ab Datenwurzel. **Neuer Prozess:** Datei unter `data/processes/<modul>/` + Katalogeintrag, dann `npm run validate:data`. Keine UI-Änderung nötig.
- Abzweigung = `decision`-Knoten mit ≥ 2 eindeutig beschrifteten Kanten; Schleifen nur mit `loop: true`; Szenarien als Entscheidungsvorgaben; alle Texte Klartext, `language` je Datei.
- Fixture: `tests/fixtures/data/` (nie ausgeliefert; im Dev per `?fixture`).

## Geänderte Schnittstellen / Entscheidungen
Siehe ADR `docs/decisions/0001-phase-1-grundlagen.md`. Abweichungen vom Entwurf: `definition`-Pfade gelten ab Datenwurzel (statt ab Katalogdatei); Vite-Modus heißt `offline` (nicht `local`, in Vite reserviert). Migrationsbedarf: keine (erste Version).

## Befehle (alle ausgeführt, siehe Testergebnisse)
```bash
npm ci                 # Install
npm run dev            # Dev-Server (http://localhost:5173/?fixture#/process/fixture-branching)
npm run typecheck && npm run lint && npm run test && npm run validate:data
npm run build          # dist/pages, dist/offline, dist/bc (+ BC-Ressourcen)
npm run verify:dist    # Artefakt- und Browser-Smokes
npm run verify:dev     # Dev-Smoke mit Fixture
npm run check          # alles zusammen
node scripts/configure-bc.mjs --id … --publisher … --platform … --application … --runtime … --idFrom … --idTo …
```
Voraussetzung: Node ≥ 22.18 (getestet 24.18.1, npm 11.16.0). Browser-Smokes: Chrome/Chromium (`CHROME_BIN`).

## Testergebnisse (2026-12-18, nach `npm ci` auf sauberem node_modules, macOS)
- `typecheck`: fehlerfrei · `lint`: fehlerfrei.
- `test`: 6 Dateien, **103 Tests grün** (Validierung inkl. 20 Fehlerfälle für IDs/Kanten/Startpunkt/Abzweigung/Schleifen/Szenarien, Schema⇄Laufzeit-Abgleich, Repository, Workflow deterministisch inkl. Zurück/Redo/Wechsel des Zweigs/Schleifen/Snapshot, App mit Mock-Host, Standalone-Host mit Fake-Umgebung, BC-Host mit Fake-Brücke, AL-Vertrag ⇄ Adapter).
- `validate:data`: OK (0 Prozesse in `data/`, 1 in der Fixture).
- `build`: pages ≈ 25 kB JS (gzip ≈ 9 kB), offline ≈ 27 kB HTML, bc ≈ 25 kB JS.
- `verify:dist` OK: relative Pfade, keine externen URLs, CSP gesetzt, Auslieferung unter `/sub/prozesswerk/` (HTTP + Chrome headless, keine Requests außerhalb des Unterpfads), Offline-Datei per `file://` gestartet, BC-Bundle im Browser gegen simulierte `InvokeExtensibilityMethod`-Brücke (ControlReady, Initialize-Theme), AL-Ressource identisch zu `dist/bc`.
- `verify:dev` OK: Fixture Ende-zu-Ende (Katalog → Prozess → Workflow → Renderer, Fehlermeldung bei unbekanntem Prozess).

## Offene Gates / Angaben (ausdrücklich NICHT bestanden oder nicht geprüft)
- **AL-Kompilierung**: nicht ausgeführt (kein `alc`/AL-Erweiterung in der Umgebung; AL-Code ist ungeprüft kompiliert).
- **BC-Sandbox/Control-Add-in-Ausführung**, BC-CSP/Iframe-Verhalten, Größenverhalten im BC-Client: nicht getestet. „BC-Integrationstest“ ist **nicht** bestanden, nur Mock.
- **BC-Zielversion, Publisher, App-GUID, ID-Bereich** unbestätigt; Page-ID `50100` ist Platzhalter. `app.json` existiert absichtlich nicht.
- Browser-Matrix: nur Chrome headless (macOS). Firefox/Safari/Edge ungeprüft. CI-Workflow (`ci.yml`) wurde **nicht** auf GitHub ausgeführt.
- Kein Deployment/Release/Push erfolgt. Kein Deploy-Workflow vorhanden (absichtlich).
- Lizenzdokumentation der Abhängigkeiten: noch offen (Phase 3, PW-019); aktuell nur Dev-Abhängigkeiten, keine Laufzeit-Bibliotheken im Bundle.
- Standalone-Host: postMessage-Einbettung (iframe-Steuerung) nicht implementiert; falls gewünscht, als eigener Adapter mit Origin-Allowlist.
- `npm ci` meldet eine Warnung zu `fsevents`-Installskripten (`allow-scripts`); ohne Auswirkung auf Build/Tests.


## Logo (2026-12-20)
- Quelle: `assets/icons/Logo.png` (unverändert). Daraus zugeschnitten: `src/assets/logo.png` (112 px, Header), `src/assets/favicon.png` (64 px), `docs/readme/logo.png` (512 px, README).
- Einbindung per `?inline` (Data-URL): funktioniert in pages/offline/bc ohne Zusatzdatei und CSP-konform (`img-src data:`). Favicon wird in `src/app/main-web.ts` gesetzt, Header-Logo in `src/ui/shell.ts`.

## Portfolio-Integration (2026-12-21)
- **Prozesswerk bleibt eigenständig**, kein Quellcode im Portfolio. Neu: `.github/workflows/pages.yml` (Deploy von `dist/pages` nach GitHub Pages, Ziel `https://samdadaa.github.io/Prozesswerk/`).
- **Rücklink:** `ShellOptions.backLink` in `src/ui/shell.ts` (optional, nur `http(s)`), befüllt in `src/app/main-web.ts` aus `VITE_PORTFOLIO_URL` (Deployment-Konfiguration, im Workflow gesetzt). Ohne Variable: kein Link (lokal, Offline, BC unverändert). `scripts/verify-dist.mjs` erlaubt `samdadaa.github.io` als Navigationsziel und prüft den Link, wenn die Variable gesetzt ist.
- **Portfolio (`AL/samdadaa.github.io`):** `Product.app` in `src/products.ts`, Button „App starten“ im Kopf der Produktseite (`src/main.ts`, `src/styles.css`). Logo war dort bereits das aktuelle.
- **Nötige GitHub-Einstellungen:** siehe `platform/github-pages/README.md` (Pages-Source „GitHub Actions“; Repo-Name bestimmt den Pfad – `Prozesswerk` vs. `prozesswerk`).
- **Nicht getestet:** der echte Deploy auf GitHub (kein Push/Deploy ohne Freigabe); lokal geprüft wurden Build, Unterpfad-Auslieferung (`/sub/prozesswerk/`), Rücklink und Portfolio-Build.
