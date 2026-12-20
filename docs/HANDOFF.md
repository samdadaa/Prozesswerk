# Agenten-Übergabe

## Aktueller Status
Phase 2 abgeschlossen am 18.12.2026. PW-008 bis PW-016 sind geprüft. [Prüfprotokoll mit Screenshots](PHASE-2.md) und [Entscheidungen](decisions/0002-phase-2.md). Als Nächstes folgt PW-017 bei Claude. Phase 3 ist offen.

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
