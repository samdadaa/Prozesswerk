# Business Central

Ziel: AL-Page mit JavaScript Control Add-in, das denselben gebündelten Web-Kern wie die Standalone-Version lädt. Keine BC-Geschäftsdaten erforderlich; die Visualisierung ist read-only.

## Struktur
| Pfad | Inhalt |
| --- | --- |
| `src/ControlAddIns/ProzesswerkControlAddIn.al` | `controladdin "PW Prozesswerk"` – Vertrag zum Web-Kern (Events/Prozeduren) |
| `src/Pages/ProzesswerkPage.Page.al` | Container-Page (`usercontrol`), reicht Optionen als JSON an `Initialize` |
| `resources/startup.js` | StartupScript (eingecheckt); ruft `Prozesswerk.bootBusinessCentral(...)` |
| `resources/prozesswerk.js`, `prozesswerk.css` | **generiert** durch `npm run build` (aus `dist/bc`), nicht eingecheckt |
| `app.template.json` | Vorlage; `app.json` wird per `scripts/configure-bc.mjs` erzeugt (nicht eingecheckt) |

## Vertrag Add-in ⇄ AL
| Richtung | Name | Parameter |
| --- | --- | --- |
| Add-in → AL | `ControlReady` | – (erst danach `Initialize` aufrufen) |
| Add-in → AL | `ProcessChanged` | `ProcessId`, `NodeId` (leer bei reiner Prozesswahl/Übersicht) |
| Add-in → AL | `ErrorOccurred` | `Code`, `Message` |
| AL → Add-in | `Initialize` | `OptionsJson`: `{"theme","processId","scenarioId","reducedMotion","locale"}`, alle optional |
| AL → Add-in | `SelectProcess` | `ProcessId`, `ScenarioId` (leere ProcessId = Übersicht) |
| AL → Add-in | `SetTheme` | `"light"` oder `"dark"` |

Die Namen müssen exakt zu `src/hosts/business-central/bc-host.ts` passen; `tests/hosts/bc-host.test.ts` prüft die Übereinstimmung automatisch.

## Build-Übergabe
```bash
npm ci
npm run build            # erzeugt dist/* und kopiert dist/bc/prozesswerk.{js,css} hierher (resources/)
node scripts/configure-bc.mjs --id <GUID> --publisher <Name> --platform <x.y.z.w> \
  --application <x.y.z.w> --runtime <x.y> --idFrom <n> --idTo <m>
```
Danach das Verzeichnis `platform/business-central` in VS Code mit der AL-Language-Erweiterung öffnen (Symbole herunterladen, kompilieren).

## Offene Angaben (nicht erfunden – vor realer Abnahme festlegen)
- **BC-Zielversion** (`platform`, `application`, `runtime`) und **Ziel** (Cloud/OnPrem).
- **Publisher** und **App-GUID**.
- **ID-Bereich**; die Page-ID `50100` ist nur ein Platzhalter und wird von `configure-bc.mjs` gegen den Bereich geprüft.
- Berechtigungen: Die Extension enthält keine Tabellen; ob ein Permission Set für die Page nötig ist, hängt von der Zielumgebung ab.
- Benötigte Symbole: nur Basisanwendung/Systemanwendung (Page, JsonObject, Message). Keine zusätzlichen Abhängigkeiten.

## Status
- Mock-getestet (simulierte `InvokeExtensibilityMethod`-Brücke, Browser-Harness in `npm run verify:dist`).
- **Nicht** getestet: AL-Kompilierung, Ausführung in einer BC-Sandbox, BC-eigene CSP/Iframe-Besonderheiten, Größenverhalten im Client. Diese Gates sind offen.
