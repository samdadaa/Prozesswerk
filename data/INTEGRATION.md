# Integration – Prozesswerk
52 Prozesse, 16 Module, 328 Knoten, 283 Kanten, 13 vorkonfigurierte Szenarien.

## Installation
Die ZIP-Datei in das Projektverzeichnis entpacken (data/ zusammenführen). Claudes Schemas sind bytegenau enthalten, der leere Katalog wird durch den ausgefüllten Katalog ersetzt.
Einstieg: data/catalog/catalog.json.

Claude verlangt relative Definitionspfade zur Katalogdatei ohne '..'. Deshalb liegen die tatsächlichen Prozessdateien in data/catalog/processes/<modul>/<prozess>.json. Die ursprünglichen data/processes/<modul>/.gitkeep bleiben unverändert. Kein zweiter Satz Prozessdateien. Ein Loader mit festem Glob auf data/processes muss stattdessen den Katalog oder data/catalog/processes verwenden.

## Datenvertrag
- schemaVersion: 1, language: de
- effects: Objekte mit text; optionale kind-Klassifikation nicht erzwungen, da mehrere Postenarten in einer Aussage vorkommen.
- notes: Array
- Entscheidungskanten: label und condition (lesbare Bedingung, kein ausführbarer Code)
- scenarios.decisions: Entscheidungsknoten-ID → ID der ausgewählten ausgehenden Kante. Alle bisherigen Szenariopfade werden damit exakt rekonstruiert.
- Quellen: sources.json im Projektroot; keine Pflicht zur Laufzeit.
- Keine Layoutkoordinaten, keine UI-Vorgaben.

## Validierung
Beide Originalschemata (bytegenau) mit JSON Schema Draft 2020-12 für den Katalog und alle 52 Dateien validiert. Alle relativen Katalogpfade, IDs, Referenzen, Endpfade und Entscheidungsszenarien geprüft. Keine inhaltliche Neuerstellung. Die Anwendung außerhalb des data-Ordners wurde nicht bereitgestellt, daher sind ihr konkreter Loader und ihre semantische Laufzeitvalidierung noch nicht getestet. Insbesondere Szenario-Mapping und Loaderpfad beim ersten Integrationstest bestätigen.
