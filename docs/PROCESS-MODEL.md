# Geplanter Prozessdatenvertrag (v1)

Claude formalisiert diesen Entwurf als TypeScript-Typen und JSON Schema. GPT erstellt darauf basierend die konkreten Workflows. Der Entwurf ist kein fertig implementierter Vertrag.

## Katalog
- schemaVersion
- processId, name, category, summary, tags, definition (relativer Pfad)
- Sprache zunächst Deutsch; Textstruktur so wählen, dass spätere Übersetzungen möglich bleiben.

## Prozessdefinition
- id, version, title, summary, module
- startNodeId
- nodes: id, type, title, description; optional actor, bcPage, document, prerequisites, effects, notes
- edges: id, from, to; optionale Beschriftung, Entscheidungsauswahl und Bedingung
- optionale Szenarien: id, title, description, initialPath/Entscheidungsvorgaben

## Knotentypen
Start, Aufgabe, Entscheidung, Beleg/Daten, Buchung, Ende. Optionale Schritte sind echte alternative Pfade. Keine Buchungslogik vorgeben, wenn Einrichtung oder Prozessvariante entscheidend ist.

## Konsistenzregeln
- IDs eindeutig; Kanten referenzieren existierende Knoten.
- Start und mindestens ein erreichbares Ende vorhanden.
- Abzweigungen verständlich beschriftet und auswählbar.
- Keine unbeabsichtigten isolierten Knoten; kontrollierte Schleifen nur wenn bewusst modelliert.
- Ein Prozess muss ohne UI-Codeänderung hinzugefügt werden können.
- Layoutkoordinaten höchstens optionale Hinweise; Datenvertrag darf keine bestimmte Diagrammbibliothek voraussetzen.

## MVP-Prozesse
1. Verkauf: Angebot → Auftrag → Lieferung und Rechnung (auch kombinierter Ablauf) → Debitorenposten → Zahlung/Ausgleich.
2. Einkauf: Bestellung → Wareneingang und Rechnung (auch kombinierter Ablauf) → Kreditorenposten → Zahlung/Ausgleich.
3. Finanzbuchhaltung: Zahlung erfassen, buchen und offenen Posten zuordnen; Varianten bzw. Teilzahlung erklären.

GPT modelliert fachlich sinnvolle Varianten, Belegübergänge und Auswirkungen auf Lager, Debitoren/Kreditoren sowie Sachposten abhängig von Einrichtung und Buchungsart. Kein Anspruch auf vollständige Abbildung aller BC-Konfigurationen. Begriffe und Aussagen vor Abnahme anhand offizieller Microsoft-Dokumentation prüfen.

Später erweiterbar: Lager, Projekte, Produktion, Service, CRM, Analyse.
