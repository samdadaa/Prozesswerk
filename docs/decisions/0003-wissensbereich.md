# ADR 0003 – Wissensbereich und Wissensvertrag

Status: umgesetzt (Referenzprozesse), Stand 2026-12-18.

## Entscheidung
- **Additiver Datenvertrag**: `node.knowledge` (optional). `schemaVersion` bleibt 1. Alte Daten bleiben gültig, Migration nicht nötig. Schema und Laufzeitvalidierung werden durch einen ajv-Abgleich in den Tests synchron gehalten.
- **Daten statt UI**: 13 Blocktypen in einer Registry (`src/knowledge/blocks.ts`). Neue Blocktypen = Typ + Validierung + Schema + ein Renderer. Keine prozessspezifische Komponente.
- **Sicherheit**: Inline-Syntax statt HTML; ausschließlich DOM-APIs/`textContent`; externe Links nur `https://learn.microsoft.com/`; CSP unverändert (`default-src 'none'`).
- **Fallback** aus vorhandenen Knotenfeldern, damit der Bereich für alle 52 Prozesse funktioniert, ohne Inhalte zu erfinden.
- **Aufbau-Animation** über einen DOM-freien Sequencer (testbar mit Fake-Timern); Pause/Überspringen/Aus; reduzierte Bewegung = sofort.
- **Navigation**: `WorkflowController.goToNode` (bekannter Pfad oder kürzester Pfad) für `step:`/`process:#`-Links.
- **Layout**: Panel als Geschwister der Visualisierung (`.work` flex, `.main` mit dem bisherigen Grid), links/rechts, Breite 300–760 px; schmal darunter. Bestehende Visualisierung unverändert.
- **Persistenz**: Seite, Breite, Animation in `localStorage`; „offen“ nur im Speicher (BC-Iframe/`file://` ohne Speicher funktioniert weiter).
- **verify-dist**: `learn.microsoft.com` ist als Link-Ziel von der „keine externen URLs“-Prüfung ausgenommen. Es sind Navigationsziele, es wird nichts geladen.

## Folgen
- BC-Bundle ≈ 253 kB (vorher ≈ 168 kB), v. a. durch die Referenzartikel.
- Inhaltsprüfung gegen Microsoft Learn bleibt ein manueller, redaktioneller Schritt.
