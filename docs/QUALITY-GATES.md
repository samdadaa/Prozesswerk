# Abnahme und Test-Harness

## Phase 1
- Reproduzierbare lokale Installation, Development-Start und Produktionsbuild.
- Typecheck, Lint, Unit-Tests, JSON-Validierung grün.
- Testdaten mit normalem Pfad und Entscheidung.
- Statischer Build funktioniert auch unter einem Unterpfad.
- Host-Adapter über Mock testbar; BC-spezifische Ressourcen isoliert.

## Phase 2
[Ergebnisse und Screenshots](PHASE-2.md)

- Alle drei MVP-Prozesse selectable und vollständig navigierbar.
- Start, Pause, Weiter, Zurück, Reset und Entscheidungen ändern den Zustand nachvollziehbar.
- Prozessdetails stimmen mit dargestelltem Ablauf überein; fachliche Quellen dokumentiert.
- Kleine und große Viewports, Light/Dark, Tastatur, Reduced Motion.
- Keine überlappenden Labels, abgeschnittenen Inhalte oder unlesbaren Knoten.
- Keine Abhängigkeit von externem Netzwerk oder realen Kundendaten.
- Visuelle Browser-Abnahme mit Screenshots aller MVP-Prozesse (mindestens Desktop + schmaler Viewport).

## Phase 3
- GitHub-Pages-Artefakt unter einem simulierten Repository-Unterpfad testen.
- Lokalen Offline-Build ohne Netzwerk testen.
- BC-Adapter per Mock prüfen; tatsächliche AL-Kompilierung und Control-Add-in-Ausführung in Sandbox separat bestätigen.
- Fehlende Sandbox/Zugang, Zielversion oder IDs als offenes Gate kennzeichnen.
- README mit validierten Befehlen, Build-Artefakten und Integrationsschritten aktualisieren.

## Test-Befehle und Build-Matrix (Stand Phase 1)
| Gate | Befehl | Prüft |
| --- | --- | --- |
| Typen | `npm run typecheck` | TypeScript strict über src, tests, scripts, Konfiguration |
| Lint | `npm run lint` | ESLint (typescript-eslint), inkl. Skripte |
| Unit/Integration | `npm run test` | Validierung, Schema-Übereinstimmung (ajv), Repository, Workflow, App+Mock-Host, Standalone-/BC-Adapter, AL-Vertrag |
| Daten | `npm run validate:data` | `data/` gegen den Vertrag (gleicher Code wie Laufzeit) |
| Build | `npm run build` | `dist/pages`, `dist/offline`, `dist/bc`, BC-Ressourcenübergabe |
| Artefakte | `npm run verify:dist` | relative Pfade, keine externen URLs, Unterpfad `/sub/prozesswerk/`, file://-Start, BC-Mock im Browser |
| Dev-E2E | `npm run verify:dev` | Fixture, Katalog, beide Pfade aller drei MVP-Prozesse, Wiedergabe und Screenshots in Chrome |
| Alles | `npm run check` | alle obigen in Reihenfolge (CI: `.github/workflows/ci.yml`) |

| Ziel | Build-Modus | Daten | Ausgabe |
| --- | --- | --- | --- |
| GitHub Pages | `pages` | fetch (`./data/…`) | `dist/pages/` |
| Offline | `offline` | eingebettet | `dist/offline/prozesswerk.html` |
| BC | `bc` | eingebettet | `dist/bc/prozesswerk.{js,css}` → `platform/business-central/resources/` |

**Nicht automatisiert prüfbar (offen):** AL-Kompilierung, Ausführung in BC-Sandbox, BC-CSP/Iframe-Verhalten, echte Browser-Matrix (nur Chrome headless), Screenreader-Test.

## Wissensbereich
- `npm run test`: Inline-Parser (inkl. unsichere Ziele), Wissensvalidierung (Fehlerfälle), Schema⇄Laufzeit-Abgleich, Referenzartikel (Quellen, Gültigkeit, Soll = Haben), `goToNode`, Sequencer (Fake-Timer), Breitenbegrenzung.
- `npm run verify:dev`: Panel öffnen/schließen, Artikel aktualisiert sich beim Schrittwechsel, Wiedergabe pausiert beim Öffnen, Aufbau überspringen, Seitenwechsel, Breite per Tastatur und Ziehen, Einstellungen nach Neuladen, Vollbild, schmal (Wissen unter Visualisierung, kein Überlauf), Kurzinfo ohne Artikel.
- `npm run verify:dist`: `learn.microsoft.com` ist als Linkziel zulässig; alle anderen externen URLs bleiben ein Fehler.
- Nicht automatisiert geprüft: inhaltliche Richtigkeit gegenüber Microsoft Learn und der BC-Version (redaktionell).
