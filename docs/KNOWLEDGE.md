# Wissensartikel – Autorenleitfaden

Jeder Prozessschritt (`node`) kann einen optionalen Wissensartikel tragen: `node.knowledge`.
Der Artikel ist reine JSON-Daten. Er enthält kein HTML und keine prozessspezifische UI. Die Oberfläche
(Wissensbereich neben der Visualisierung) rendert alle Artikel mit denselben generischen Bausteinen.
Neue Artikel brauchen deshalb **keine Codeänderung**: JSON ergänzen, `npm run validate:data`, `npm run build`.

Der Vertrag ist **additiv** zu Prozessvertrag v1 (`schemaVersion` bleibt 1). Prozesse ohne `knowledge`
bleiben gültig; für sie zeigt der Wissensbereich automatisch eine Kurzinfo aus den vorhandenen Knotenfeldern
(Beschreibung, Rolle, Voraussetzungen). Typen: `src/core/types/knowledge.ts`. Schema: `data/schema/process.schema.json`
(`$defs/knowledge`, `$defs/block`). Laufzeitvalidierung: `src/core/validation/validate-knowledge.ts`.

## Aufbau

```json
"knowledge": {
  "lead": "Ein bis zwei Sätze, die zuerst erscheinen.",
  "scope": "Gültig für: Standardablauf, BC ab Version 2025 Wave 1, Lokalisierung DE …",
  "reviewed": "2026-12-18",
  "sections": [
    { "id": "howto", "kind": "howto", "blocks": [
      { "type": "steps", "items": [
        { "text": "Öffnen Sie **Verkaufsrechnungen** und wählen Sie **Neu**." }
      ] }
    ] }
  ],
  "sources": [
    { "title": "Verkaufsrechnung erstellen", "url": "https://learn.microsoft.com/en-us/dynamics365/business-central/sales-how-invoice-sales" }
  ]
}
```

- `lead` (Pflicht), `sections` (mindestens ein Abschnitt), `sources` (mindestens eine Quelle, nur `https://learn.microsoft.com/`).
- `scope` benennt Version, Lokalisierung und Einrichtungsabhängigkeit. Für Referenzartikel ist es Pflicht (Test).
- `reviewed` ist das Prüfdatum `YYYY-MM-DD`.
- Abschnitt-`id` ist je Artikel eindeutig. `title` überschreibt die Standardüberschrift der Art.
- Es werden **nur vorhandene Abschnitte** gezeigt. Ein Schritt ohne Fehlerbild hat schlicht keinen `errors`-Abschnitt.

### Abschnittsarten (`kind`) und Standardüberschrift

| kind | Überschrift | Inhalt |
| --- | --- | --- |
| `background` | Fachlicher Hintergrund | Zweck, Einordnung |
| `prerequisites` | Voraussetzungen | vorherige Schritte, Stammdaten |
| `setup` | Erforderliche Einrichtung | Einrichtungsseiten und -felder |
| `pages` | Seiten, Felder und Aktionen | Namen in BC |
| `howto` | So gehen Sie vor | Schritt-für-Schritt |
| `options` | Funktionen und Optionen | Varianten |
| `decision-help` | Entscheidungshilfe | wann welche Funktion |
| `postings` | Belege, Posten und Buchungen | Belegkette, Posten, Soll/Haben |
| `followup` | Wie es weitergeht | Folgetätigkeiten, Folgeprozesse |
| `errors` | Typische Fehler | Meldung, Ursache, Lösung |
| `corrections` | Korrekturen und Storno | Gutschrift, Rücknahme |
| `transfers` | Umbuchungen und Umlagerungen | nur wenn fachlich relevant |
| `example` | Praxisbeispiel | konkrete Zahlen |

## Blocktypen

| type | Pflichtfelder | Zweck |
| --- | --- | --- |
| `text` | `text` | Absatz |
| `heading` | `text`, optional `level` 3/4 | Zwischenüberschrift |
| `steps` | `items[{text, detail?}]` | nummerierte Anleitung |
| `checklist` | `items[]` | abhakbare Voraussetzungen |
| `table` | `columns[]`, `rows[][]` | Vergleich; jede Zeile so breit wie `columns` |
| `posting` | `lines[{account, debit?, credit?, note?}]` | Soll/Haben; **je Zeile genau eine Seite**; Summe Soll = Summe Haben |
| `callout` | `kind` info/tip/warning, `text` | Hinweis, Tipp, Warnung |
| `troubleshoot` | `items[{message, exact?, cause, solution}]` | Fehler, Ursache, Lösung |
| `details` | `summary`, `blocks[]` | aufklappbar; höchstens 2 Ebenen |
| `diagram` | `variant` flow/tree/chain, `nodes[]`, `edges[]` | Flowchart, Entscheidungsbaum, Belegkette (SVG, automatisches Layout, animiert) |
| `illustration` | `name` aus `ILLUSTRATIONS` | vorhandene Prozessillustration |
| `definitions` | `items[{term, text}]` | Begriff/Feldliste |
| `links` | `items[{label, process? / step? / url?}]` | Verweise |

Diagramme: Kanten müssen auf vorhandene Knoten zeigen. Im Baum (`tree`) hat jede Verzweigung eine Entscheidung als
Wurzel und beschriftete Kanten. Knotenarten: `step`, `decision`, `document`, `posting`, `ledger`, `end`.

## Inline-Syntax in allen Textfeldern

`**fett**`, `*kursiv*`, `` `code` ``, `[Text](Ziel)`. Alles andere ist Text (HTML wird nie interpretiert; es gibt kein `innerHTML`).
Linkziele:

- `step:<knoten-id>` – anderer Schritt im selben Prozess (springt dorthin; unbekannte ID = Validierungsfehler),
- `process:<prozess-id>` oder `process:<prozess-id>#<knoten-id>` – anderer Prozess (gegen den Katalog geprüft, im Repository),
- `https://learn.microsoft.com/…` – einzige erlaubte externe Domain; öffnet in neuem Tab mit `noopener noreferrer`.

Alles andere (`javascript:`, `http:`, fremde Domains, `user@host`) wird abgelehnt.

## Fachliche Qualitätsregeln

1. **Microsoft Learn ist die primäre Quelle**, jeder Artikel nennt mindestens eine. Eigenständig formulieren, nicht kopieren.
2. **Nichts erfinden.** Seiten-, Feld- und Aktionsnamen nur aufnehmen, wenn sie belegt sind. Abweichungen je Version/Sprache in `scope` nennen.
3. **Fehlermeldungen**: Wortlaut nur mit `exact: true`, wenn er sicher ist. Sonst `exact: false` (wird als „sinngemäß“ gekennzeichnet). Meldungen unterscheiden sich je Version und Sprache.
4. **Bedingte Buchungen** immer mit `condition` ausweisen (z. B. „bei automatischer Kostenbuchung“, „bei Skonto“). Zahlenbeispiele sind Beispiele, keine Vorgabe.
5. Nur relevante Abschnitte; keine Wiederholung der Knotenbeschreibung; Karten/Details sparsam.
6. Prüfdatum `reviewed` bei jeder inhaltlichen Änderung aktualisieren.

## Ablauf für einen neuen Artikel

1. `knowledge` am Knoten in der Prozess-JSON ergänzen (Referenz: `data/processes/sales/quote-to-cash.json`).
2. `npm run validate:data` – prüft Struktur, Links (auch prozessübergreifend), Tabellenbreiten, Buchungsseiten, Diagrammkanten.
3. `npm start`, Prozess öffnen, **Wissen** wählen und den Aufbau ansehen (Hell/Dunkel, schmal).
4. `npm run check`.

## Bedienung (für Nutzer)

- **Wissen** in der Transportleiste öffnet den Bereich; die Wiedergabe pausiert dabei. Beim Schrittwechsel aktualisiert er sich.
- Seite wechseln (links/rechts), Breite ziehen oder per Pfeiltasten am Trenner ändern (Einstellung bleibt gespeichert, Öffnen nicht).
- Animierter Aufbau: pausieren, überspringen, ausschalten. Bei „reduzierte Bewegung“ erscheint alles sofort.
- Schmal (≤ 850 px): Wissen steht unter der Visualisierung.

## Status der Inhalte

Alle 447 Prozessschritte im Katalog haben Wissensartikel. Als ausführliche Referenzen dienen der Angebotsprozess, die direkte Verkaufsrechnung, die Mandanteneinrichtung sowie die 118 in PW-021 vertieften Artikel der 22 neuen Abläufe. Der Einstieg benennt die Voraussetzungen, die Arbeitsschritte beschreiben die BC-Aktionen und der Abschluss nennt prüfbare Ergebnisse. Entscheidungshilfen, Buchungsbeispiele und Korrekturen stehen an den Schritten, an denen sie für den Vorgang relevant sind.

Die 22 neuen Abläufe und die Praxisprüfungen in den 52 älteren Abläufen wurden mit Microsoft Learn für Business Central abgeglichen. Die übrigen Abschnitte älterer Artikel wurden noch nicht vollständig einzeln redigiert. Die Prüfung in einer echten BC-Sandbox steht aus. Die [Abdeckung je Modul](PROCESS-COVERAGE.md) zeigt den Stand.
