# Prüfung der Phase 2 · 18.12.2026

Geprüft im Dev-Server mit lokalem Chrome. Die Screenshots zeigen die Entscheidungspunkte. Die automatisierten Tests durchlaufen auch beide Zweige bis zum Ende.

| Prozess | 1366 × 840, hell | 390 × 780, dunkel und reduzierte Bewegung |
| --- | --- | --- |
| Verkauf | [Desktop](screenshots/phase-2/sales-quote-to-cash-desktop.png) | [Schmal](screenshots/phase-2/sales-quote-to-cash-narrow.png) |
| Einkauf | [Desktop](screenshots/phase-2/purchase-order-to-payment-desktop.png) | [Schmal](screenshots/phase-2/purchase-order-to-payment-narrow.png) |
| Finanzbuchhaltung | [Desktop](screenshots/phase-2/finance-customer-payment-desktop.png) | [Schmal](screenshots/phase-2/finance-customer-payment-narrow.png) |

## Ergebnisse

- PW-008 und PW-009 bestanden. [Übersicht](screenshots/phase-2/catalog.png), Suche, Modulfilter, Prozesswechsel, Rückkehr mit erhaltenem Filter, Deep-Link mit Szenario und Fehleranzeige geprüft.
- PW-010 bestanden. Positions- und Kantentest für 52 Definitionen in beiden Breiten. Zoom, Gesamtansicht, aktueller Schritt und Pfade im Browser geprüft.
- PW-011 und PW-012 bestanden. Timer mit simulierten Zeitabläufen getestet. Chrome prüft Abspielen, Pause, Tempo, Zurück, Reset, schnelle Eingaben, Entscheidungsfokus und Übereinstimmung von Knoten und Detailtitel.
- PW-013 bis PW-015 bestanden. Je zwei Szenarien und zwei manuell gewählte Pfade pro Beispiel. Fachlicher Abgleich mit den unten aufgeführten Quellen. Die anderen 49 Prozesse wurden technisch validiert, eine fachliche Prüfung dieser Inhalte war außerhalb des Auftrags.
- PW-016 bestanden. Sechs Ansichten visuell geprüft. Nach Anpassung der Spaltenbreite sind beide Zweige bei 390 px sichtbar. Der Browsertest prüft horizontale Grenzen, Textüberlauf, Tab und Enter, Fokus, Bewegung und JavaScript-Fehler. Keine BC-Sandbox, kein Screenreader-Test und keine browserübergreifende Abnahme.

## Fachlicher Abgleich

Die Beispiele beschreiben synthetische Standardfälle. Lagerablauf, Buchungsgruppen, Steuern und Kostenbuchung hängen von der Einrichtung ab.

- Verkauf folgt [Angebot und Umwandlung](https://learn.microsoft.com/de-de/dynamics365/business-central/sales-how-make-offers), [Verkaufsauftrag](https://learn.microsoft.com/en-us/dynamics365/business-central/sales-how-sell-products) und [getrennter oder gemeinsamer Buchung](https://learn.microsoft.com/en-us/dynamics365/business-central/ui-post-sales). Die Lieferung allein erzeugt im Beispiel noch keine offene Rechnung.
- Einkauf folgt [Bestellung, Eingang und Rechnung](https://learn.microsoft.com/en-us/dynamics365/business-central/purchasing-how-record-purchases) und [Kreditorenausgleich](https://learn.microsoft.com/en-us/dynamics365/business-central/payables-how-apply-purchase-transactions-manually). Die [Buchungsgruppen](https://learn.microsoft.com/en-us/dynamics365/business-central/finance-posting-groups) bestimmen die Sachkonten.
- Die [Zuordnung von Kundenzahlungen](https://learn.microsoft.com/en-us/dynamics365/business-central/receivables-how-apply-sales-transactions-manually) erlaubt Teilbeträge. Bei 1.000 € Forderung und 600 € zugeordneter Zahlung verbleiben ohne Skonto, Toleranz oder Kursdifferenz 400 € auf der Rechnung. Die Zahlung selbst ist vollständig zugeordnet.

Die Links in data/sources.json dienen der Dokumentation. Zur Laufzeit werden keine Quellen abgerufen.
