# ADR 0001 – Grundlagen der Phase 1 (Claude)

Status: angenommen (2026-12-18) · Gilt bis zur ausdrücklichen Änderung durch den Benutzer.

## Toolchain
- TypeScript 6 (strict + `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `verbatimModuleSyntax`, `erasableSyntaxOnly`), Vite 8, Vitest 5, ESLint 10 (typescript-eslint). Nur Dev-Abhängigkeiten; **keine Laufzeit-Abhängigkeiten** im ausgelieferten Code.
- `ajv` (nur Dev) prüft in Tests, dass die JSON-Schemas mit der Laufzeitvalidierung übereinstimmen. Die Laufzeit nutzt ihn nicht (eigene Validierung wegen Semantikregeln und Bundlegröße).
- Relative Imports mit `.ts`-Endung (`allowImportingTsExtensions`), damit Node (≥ 22.18, Type-Stripping) `src/core` direkt in `scripts/` nutzen kann – ein einziger Validierungscode für Laufzeit, CI und Tests, ohne `tsx`.

## Daten
- JSON ist Wahrheit; Typen, JSON Schema und Validierung sind drei Sichten auf denselben Vertrag. Das Schema deckt Struktur ab; Semantik (Referenzen, Start/Ende, Erreichbarkeit, Abzweigungen, Schleifen, Szenarien) nur `src/core/validation`.
- `definition`-Pfade im Katalog gelten ab Datenwurzel `data/` (nicht ab Katalogdatei), damit kein `..` nötig und Pfade sicher prüfbar sind.
- Abzweigung = Knoten vom Typ `decision` mit ≥ 2 ausgehenden, eindeutig beschrifteten Kanten. Optionale Schritte sind echte Alternativpfade.
- Schleifen nur mit `loop: true` an der Rückkante; Endlosschleifen ohne erreichbares Ende sind Fehler.
- `scenarios[].decisions` sind Vorgaben (Knoten → Kante); der Nutzer kann jederzeit abweichen.
- `schemaVersion` ist 1; spätere Änderungen erhöhen sie und brauchen Migrationshinweise in `docs/HANDOFF.md`.

## Workflow-Kern
- `src/workflows/engine.ts`: reine Funktionen über unveränderlichem `WorkflowState` (Trail aus Knoten+Kante, Index). Zurück behält die Zukunft als Redo; eine andere Wahl verwirft sie. `WorkflowController` ist der dünne zustandsbehaftete Wrapper.
- Jeder Zustandswechsel liefert eine `StepTransition` mit monoton steigender `revision`. Animation folgt dem Zustand, der Zustand wartet nie auf Animation (Synchronität über `revision`).
- Snapshots (`processId`, `scenarioId`, `edgeIds`, `index`) ermöglichen Deep-Links/Persistenz; sie werden beim Wiederherstellen gegen die Definition geprüft.

## Schnittstellen für Phase 2
- `WorkflowRenderer`/`RendererHandle` (`src/visualization/types.ts`) und `AnimationController`/`PlaybackController` (`src/animation/types.ts`) sind **nur Verträge**. `outline-renderer.ts` und `src/ui/shell.ts` sind ausdrücklich technische Platzhalter und von GPT ersetzbar.
- Die App (`src/app`) ist DOM-frei; UI abonniert `AppApi.subscribe` und `getWorkflow()`.

## Hosts
- Ein Host-Adapter (`HostAdapter`) pro Umgebung; die App kennt nur `AppApi`/`AppEvent`. Standalone (Hash-Routing `#/process/<id>[/<szenario>]`, `?theme=`), BC (`BusinessCentralHost` + injizierbare `BcBridge`), `MockHost` (Tests).
- BC-Vertrag (Events `ControlReady`, `ProcessChanged`, `ErrorOccurred`; Prozeduren `Initialize`, `SelectProcess`, `SetTheme`) steht im AL-Code und in `BC_EVENTS`/`BC_PROCEDURES`; ein Test hält beides synchron.
- `initialize` darf mehrfach aufgerufen werden: Katalog wird einmal geladen, Optionen werden je Aufruf angewendet (BC lädt zuerst, AL initialisiert danach).

## Build und Packaging
- Drei Ziele aus einem Code: `pages` (Mehrdatei, Daten per fetch aus `./data/`), `offline` (eine HTML-Datei, JS/CSS/Daten eingebettet, file://-tauglich), `bc` (IIFE `Prozesswerk` + CSS, Daten eingebettet). Der Vite-Modus heißt `offline`, da `local` in Vite reserviert ist.
- `base: './'`; keine absoluten Pfade. Strikte CSP-Meta für pages/offline (Inline-Skript per SHA-256), BC-Seite unterliegt der BC-CSP.
- Eingebettete Daten werden über ein virtuelles Modul (`virtual:pw-embedded-data`) bereitgestellt, nicht über dynamische Imports (diese brechen im Inline-Build).
- BC-Ressourcen werden aus `dist/bc` nach `platform/business-central/resources/` kopiert (generiert, gitignored). Nur `startup.js` ist eingecheckt.

## BC / AL
- `app.json` wird bewusst nicht eingecheckt: `app.template.json` + `scripts/configure-bc.mjs` verlangen Zielversion, Publisher, GUID und ID-Bereich explizit. Objekt-ID `50100` in der Page ist ein Platzhalter und wird vom Skript gegen den bestätigten Bereich geprüft.
