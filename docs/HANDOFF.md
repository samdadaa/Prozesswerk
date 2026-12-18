# Agenten-Übergabe

## Aktueller Status
Phase 1 (Claude) abgeschlossen am 2026-12-18. Fundament lauffähig und getestet; **keine** visuelle Gestaltung, keine Animationen, keine fachlichen Workflows (bewusst GPT vorbehalten). Nächster Schritt: **GPT, PW-008**.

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

## Einstiegspunkte für GPT (Phase 2)
| Zweck | Datei |
| --- | --- |
| App-Schnittstelle für UI/Hosts | `src/app/types.ts` (`AppApi`, `AppState`), `src/app/app.ts` (`createApp`) |
| Workflow-Zustand/Befehle/Events | `src/workflows/controller.ts` (`WorkflowController`: `view`, `next/back/choose/reset/goToStep/restore`, `subscribe`) |
| Ansicht (abgeleitet) | `src/workflows/types.ts` (`WorkflowView`, `StepTransition` mit `revision`) |
| Renderer ersetzen | `src/visualization/types.ts` (`WorkflowRenderer`), Platzhalter `outline-renderer.ts` |
| Animation/Playback | `src/animation/types.ts` (`AnimationController`, `PlaybackController`, `NoopAnimationController`) |
| UI ersetzen | `src/ui/shell.ts` (Platzhalter, nur `textContent`), Mount in `src/app/main-web.ts` und `src/app/main-bc.ts`; Ordner `src/ui/components`, `views`, `src/styles` |
| Styles | `src/styles/base.css` ist nur ein technischer Stub (`color-scheme`, `.pw-visually-hidden`); Tokens/Themes: PW-008 |
| Daten laden | `createDefaultSource()` in `src/app/data-source.ts` (fetch bei pages/dev, eingebettet bei offline/bc) |

Spielregeln, die GPT einhalten muss, damit die Ziele weiter funktionieren:
1. **Nie auf Animation warten**: Zustand ist sofort gültig; Animation folgt über `transition.revision` (veraltete verwerfen). Siehe Kommentar in `animation/types.ts`.
2. Host-Spezifika nur in `src/hosts`; UI nutzt ausschließlich `AppApi`.
3. Dynamische `import()`s und externe Assets vermeiden/prüfen: Offline-Build erlaubt nur **eine** Datei und bricht bei zusätzlichen Asset-Dateien ab (`vite.config.ts`). Bilder/Fonts → klein halten (werden bis `assetsInlineLimit` inline) oder SVG inline. Keine CDN/Fonts-URLs; `npm run verify:dist` schlägt bei externen URLs fehl.
4. CSP: `script-src` nur eigene Datei bzw. Hash; `style-src 'unsafe-inline'` ist erlaubt. Kein `eval`, kein Inline-Event-Handler, kein `innerHTML` mit Daten.
5. Neue Prozessdaten müssen `npm run validate:data` bestehen; Schemaänderung = `schemaVersion` + Migrationsnotiz hier.
6. Phase 2 sollte `src/ui/shell.ts` und `outline-renderer.ts` ersetzen, nicht parallel danebenstellen; `tests/hosts` und `verify:dev` ggf. mitanpassen (verify:dev prüft Platzhalter-Texte wie „Schritt 1/1: Start“ und `data-node-id`).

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

## Nächster Agent
GPT: Phase 2 (PW-008 bis PW-016) auf dieser Grundlage. Fachliche Workflows als JSON in `data/processes/{sales,purchase,finance}/` plus Katalogeinträge; Quellen laut docs/QUALITY-GATES.md dokumentieren. Danach Claude: PW-017 (Integration, Ziel-Builds, BC-Sandbox falls verfügbar).
