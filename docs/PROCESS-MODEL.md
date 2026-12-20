# Prozessdatenvertrag (v1)

**Status: implementiert (PW-002).** Maßgeblich sind `src/core/types/process.ts` (Typen), `data/schema/*.schema.json` (Struktur) und `src/core/validation` (Struktur + Semantik). Dieses Dokument beschreibt die Absicht; bei Abweichungen gilt der Code, und die Abweichung ist hier nachzuziehen.

## Dateien und Pfade
- Datenwurzel: `data/`. Katalog: `data/catalog/catalog.json`. Definitionen: `data/processes/<modul>/<name>.json`.
- `definition` im Katalog ist ein relativer `.json`-Pfad **ab Datenwurzel** (z. B. `processes/sales/order-to-cash.json`); kein `..`, kein Schema, kein führender Slash.
- Neuer Prozess = neue Definitionsdatei + Katalogeintrag. Keine Codeänderung nötig (`npm run validate:data` prüft).
- Test-Fixtures liegen ausschließlich unter `tests/fixtures/data/` und sind nie Teil der Auslieferung.

## Feldübersicht (v1, Kurzform)
- Katalog: `schemaVersion` (=1), `language`, `processes[]` {`processId`, `name`, `category`, `summary`, `tags[]`, `definition`}.
- Definition: `schemaVersion` (=1), `id`, `version`, `language`, `title`, `summary`, `module`, `startNodeId`, `nodes[]`, `edges[]`, optional `scenarios[]`.
- Knoten: `id`, `type` (`start|task|decision|document|posting|end`), `title`, `description`; optional `actor`, `bcPage`, `document` (Texte), `prerequisites[]`, `notes[]`, `effects[]` {`kind?` (`document|customerLedger|vendorLedger|generalLedger|itemLedger|other`), `text`}, `layout` {x,y} (nur Hinweis).
- Kanten: `id`, `from`, `to`; optional `label`, `condition` (Text, keine ausführbare Logik), `isDefault`, `loop`.
- Szenarien: `id`, `title`, `description`, `decisions` (Entscheidungsknoten-ID → Kanten-ID).
- IDs: `^[A-Za-z][A-Za-z0-9._-]{0,63}$`. Unbekannte Eigenschaften sind Fehler (Tippfehler sollen auffallen). `$schema` ist als Editor-Hinweis erlaubt.
- Texte sind Klartext (kein HTML/Markdown); Renderer müssen sie als Text ausgeben. Sprache je Datei in `language`; Übersetzungen später als zusätzliche Dateien je Sprache, ohne Strukturänderung.

## Entwurfsentscheidungen
Siehe `docs/decisions/0001-phase-1-grundlagen.md` (u. a. Abzweigungsregeln, Schleifen, Szenarien, Warnungen).

## Ursprünglicher Entwurf (Anforderungen)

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
- Abzweigungen verständlich beschriftet und auswählbar (umgesetzt: >1 ausgehende Kante nur an `decision`, jede mit eindeutigem `label`, höchstens eine `isDefault`).
- Keine unbeabsichtigten isolierten Knoten; kontrollierte Schleifen nur wenn bewusst modelliert (umgesetzt: Rückkante braucht `loop: true`; von jedem erreichbaren Knoten muss ein Ende erreichbar sein).
- Ein Prozess muss ohne UI-Codeänderung hinzugefügt werden können.
- Layoutkoordinaten höchstens optionale Hinweise; Datenvertrag darf keine bestimmte Diagrammbibliothek voraussetzen.

## MVP-Prozesse
1. Verkauf: Angebot → Auftrag → Lieferung und Rechnung (auch kombinierter Ablauf) → Debitorenposten → Zahlung/Ausgleich.
2. Einkauf: Bestellung → Wareneingang und Rechnung (auch kombinierter Ablauf) → Kreditorenposten → Zahlung/Ausgleich.
3. Finanzbuchhaltung: Zahlung erfassen, buchen und offenen Posten zuordnen; Varianten bzw. Teilzahlung erklären.

GPT modelliert fachlich sinnvolle Varianten, Belegübergänge und Auswirkungen auf Lager, Debitoren/Kreditoren sowie Sachposten abhängig von Einrichtung und Buchungsart. Kein Anspruch auf vollständige Abbildung aller BC-Konfigurationen. Begriffe und Aussagen vor Abnahme anhand offizieller Microsoft-Dokumentation prüfen.

Später erweiterbar: Lager, Projekte, Produktion, Service, CRM, Analyse.

## Wissensartikel (additiv, Stand Wissensbereich)
`node.knowledge` ist optional und ändert `schemaVersion` nicht. Aufbau, Blocktypen, Inline-Syntax und Qualitätsregeln: [KNOWLEDGE.md](KNOWLEDGE.md).
