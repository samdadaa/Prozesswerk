# Integration – Prozesswerk
74 Prozesse, 16 Module, 447 Knoten, 380 Kanten, 15 vorkonfigurierte Szenarien.

## Installation
Der Katalog liegt in data/catalog/catalog.json. Alle Definitionspfade gelten gemäß ADR 0001 ab data/. Die Definitionen liegen unter data/processes/<modul>/ (Pfade im Katalog: processes/<modul>/<name>.json). Ein zweiter Dateisatz existiert nicht mehr.

## Datenvertrag
- schemaVersion: 1, language: de
- effects: Objekte mit text; optionale kind-Klassifikation nicht erzwungen, da mehrere Postenarten in einer Aussage vorkommen.
- notes: Array
- Entscheidungskanten: label und condition (lesbare Bedingung, kein ausführbarer Code)
- scenarios.decisions: Entscheidungsknoten-ID → ID der ausgewählten ausgehenden Kante. Alle bisherigen Szenariopfade werden damit exakt rekonstruiert.
- Quellen: data/sources.json; keine Pflicht zur Laufzeit.
- Keine Layoutkoordinaten, keine UI-Vorgaben.

## Validierung
Schema und Laufzeitprüfung für alle 74 Prozesse bestanden. Die drei fachlichen Beispiele und die getesteten Szenarien sind in [Phase 2](../docs/PHASE-2.md) dokumentiert.

Die Ergänzungen aus PW-020 und deren fachliche Grenzen sind in der [Prozessabdeckung](../docs/PROCESS-COVERAGE.md) dokumentiert.
