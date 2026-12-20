# Architektur

## Zielbild
Ein Web-Kern, drei Auslieferungswege. Keine unabhängigen Implementierungen pro Plattform.

```text
JSON-Prozesskatalog
    -> Validierung / Repository
    -> Workflow-Engine (Zustand, Entscheidungen, Navigation)
    -> Darstellung / Animation / Detailansicht
    -> gemeinsame Web-App
           |--> GitHub Pages (statischer Build)
           |--> Lokaler Offline-Build
           |--> BC Control Add-in (Host-Adapter)
```

## Verantwortlichkeiten
| Pfad | Zweck |
| --- | --- |
| src/app | Bootstrap, Navigation, Host-Auswahl |
| src/core | Typen, Validierung, Prozess-Repository, Workflow-Zustand |
| src/workflows | Laufzeitlogik für Pfade, Entscheidungen, Schrittwechsel |
| src/ui | Komponenten, Layout, Prozessauswahl, Detailansicht |
| src/visualization | Diagramm-Rendering, Knoten und Verbindungen, Layout |
| src/animation | Animationssteuerung, Übergänge, reduzierte Bewegung |
| src/styles | Tokens, Themes, globale Styles |
| src/hosts | Standalone- und BC-Adapter; gleiche öffentliche App-Schnittstelle |
| data | Prozesskatalog, JSON-Definitionen, Schema |
| assets | Eigene Icons und statische Ressourcen |
| platform/business-central | Eigenständige AL-Extension mit Page und Control Add-in |
| platform/github-pages | GitHub-Pages-Auslieferungshinweise |
| platform/local | Offline-Auslieferungshinweise |
| scripts | Build, Packaging, Validierung |
| tests | Unit-, Integrations-, Browser- und Host-Tests |

## Plattformen
- **GitHub Pages:** Statische Assets, relative Pfade, keine serverseitigen Routen. Direkte Links via Hash-Routing oder alternative statisch kompatible Navigation. CI baut und prüft das Artefakt.
- **Lokal:** Vollständiger Offline-Betrieb. Bevorzugt selbstständiges HTML mit eingebetteten Daten und Assets; falls technische Gründe dagegen sprechen, dokumentierter lokaler statischer Server als Fallback.
- **BC:** Weiterverwendung der gleichen Web-Runtime innerhalb eines JS Control Add-ins. Host-Adapter abstrahiert Initialisierung, Größe, Theme und optionaler Vorauswahl. AL-Seite dient als Container, nicht als zweiter Workflow-Renderer. Zielversion, Publisher und ID-Bereich nicht erfinden; vor echter BC-Abnahme festlegen. Build-Ressourcen bei der Paketierung lokal bündeln.

## Bibliotheken
Claude richtet TypeScript-Toolchain und Test-Harness ein. GPT wählt nach Prototyping die einfachste geeignete Visualisierungs- und Animationsmethode. Keine Verpflichtung für eine bestimmte UI- oder Diagrammbibliothek. Externe Bibliotheken müssen lokal gebündelt sein und ihre Lizenzen dokumentiert werden.

## Daten
Statische, synthetische Lerninhalte, keine Kundendaten. Kein ERP-Backend. Erweiterbarkeit über JSON ohne Änderung der UI-Logik.

## Umsetzungsstand nach Phase 2
Siehe [Fundament](decisions/0001-phase-1-grundlagen.md) und [Prozessansicht](decisions/0002-phase-2.md).

| Schicht | Ort | Öffentliche Schnittstelle |
| --- | --- | --- |
| Datenvertrag | `src/core/types`, `data/schema` | `ProcessDefinition`, `ProcessCatalog` |
| Validierung | `src/core/validation` | `validateProcess`, `validateCatalog` → `ValidationResult` mit `issues` |
| Repository | `src/core/repository` | `ProcessRepository` über `ProcessSource` (`FetchProcessSource`, `EmbeddedProcessSource`) |
| Workflow | `src/workflows` | `WorkflowController` (next/back/choose/reset/goToStep/restore, `subscribe`, `view`), reine Engine-Funktionen |
| App | `src/app` | `createApp({source, host})` → `AppApi` (DOM-frei) |
| Hosts | `src/hosts` | `HostAdapter`: `StandaloneHost`, `BusinessCentralHost`, `MockHost` |
| Darstellung | `src/visualization` | `graphRenderer` mit HTML-Knoten, SVG-Pfaden und automatischem Layout |
| Animation | `src/animation` | `flow` und `playback` implementieren die vorhandenen Verträge |
| Oberfläche | `src/ui` und `src/styles` | Katalog, Arbeitsbereich, Details, Themes |

Datenfluss: `ProcessSource → ProcessRepository (validiert) → WorkflowController → (WorkflowEvent: view + transition) → Renderer/Animation/Detailansicht`. Hosts sprechen nur `AppApi`/`AppEvent`.

## Wissensbereich
| Schicht | Ort | Aufgabe |
| --- | --- | --- |
| Vertrag | `src/core/types/knowledge.ts`, `data/schema` | Artikel, Abschnitte, 13 Blocktypen |
| Inline/Links | `src/core/knowledge` | sichere Inline-Syntax, Linkziele |
| Validierung | `src/core/validation/validate-knowledge.ts`, `cross-links.ts` | Struktur, Semantik, Links (auch prozessübergreifend) |
| Rendering | `src/knowledge` | `blocks` (Registry), `diagram` (SVG), `article`, `fallback`, `sequencer`, `panel`, `settings` |
| Stil | `src/styles/knowledge.css` | Panel, Artikel, Aufbau-Animation, Hell/Dunkel, Schmal |

Der Wissensbereich ist ein Geschwister der Visualisierung in `workspace.ts`; Navigation läuft über `WorkflowController.goToNode`. Details: [ADR 0003](decisions/0003-wissensbereich.md), [KNOWLEDGE.md](KNOWLEDGE.md).
